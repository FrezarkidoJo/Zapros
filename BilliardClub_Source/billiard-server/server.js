const express = require('express')
const cors = require('cors')
const { Pool } = require('pg')
require('dotenv').config()

const app = express()
const PORT = process.env.PORT || 3001

app.use(cors())
app.use(express.json())

const pool = new Pool({
  user: process.env.DB_USER || 'postgres',
  host: process.env.DB_HOST || 'localhost',
  database: process.env.DB_NAME || 'billiard-DB',
  password: process.env.DB_PASSWORD || 'postgres',
  port: process.env.DB_PORT || 5432,
})

// --- ROUTES ---

// 1. Tables
app.get('/api/tables', async (req, res) => {
  try {
    const { date, time, guests } = req.query
    let query = 'SELECT * FROM Столы'
    let params = []

    if (date && time) {
      // Logic to filter available tables
      query = `
        SELECT * FROM Столы s
        WHERE id_стола NOT IN (
          SELECT id_стола FROM Бронирование 
          WHERE дата_бронирования = $1 AND время_бронирования = $2
        )
      `
      params = [date, time]
    }

    const result = await pool.query(query, params)
    res.json(result.rows)
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Server error' })
  }
})

app.get('/api/tables/:id', async (req, res) => {
  try {
    const { id } = req.params
    const result = await pool.query('SELECT * FROM Столы WHERE id_стола = $1', [id])
    if (result.rows.length === 0) return res.status(404).json({ error: 'Table not found' })
    res.json(result.rows[0])
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Server error' })
  }
})

// 2. Booking
app.post('/api/bookings', async (req, res) => {
  const { id_пользователя, id_стола, дата_бронирования, часы } = req.body // часы is an array
  try {
    // Using the stored procedure provided in SQL
    const result = await pool.query(
      'SELECT * FROM бронирование_нескольких_часов($1, $2, $3, $4)',
      [id_пользователя, id_стола, дата_бронирования, часы]
    )
    const { успешно, сообщение } = result.rows[0]
    if (!успешно) return res.status(400).json({ error: сообщение })
    res.json({ message: сообщение })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Server error' })
  }
})

app.get('/api/bookings/busy-dates', async (req, res) => {
  try {
    // Dates where all tables are fully booked for all hours
    const result = await pool.query(`
      SELECT дата_бронирования 
      FROM Бронирование 
      GROUP BY дата_бронирования 
      HAVING COUNT(*) >= (SELECT COUNT(*) FROM Столы) * (SELECT COUNT(*) FROM Доступное_время)
    `)
    res.json(result.rows.map(r => r.дата_бронирования))
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Server error' })
  }
})

// 3. Cues
app.get('/api/cues', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM Знаменитые_кии')
    res.json(result.rows)
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Server error' })
  }
})

// 4. Auth (Simple mock for now)
app.post('/api/login', async (req, res) => {
  const { email, password } = req.body
  try {
    const result = await pool.query('SELECT * FROM Пользователи WHERE email = $1 AND пароль = $2', [email, password])
    if (result.rows.length === 0) return res.status(401).json({ error: 'Invalid credentials' })
    res.json(result.rows[0])
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Server error' })
  }
})

// 5. Messenger
app.get('/api/messages/:userId', async (req, res) => {
  const { userId } = req.params
  try {
    const result = await pool.query(`
      SELECT m.*, u.Имя, u.Фамилия 
      FROM Сообщения m
      JOIN Пользователи u ON m.id_отправителя = u.id_пользователя
      WHERE m.id_чата IN (SELECT id_чата FROM Участники_чата WHERE id_пользователя = $1)
      ORDER BY m.время_отправки ASC
    `, [userId])
    res.json(result.rows)
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Server error' })
  }
})

app.post('/api/messages', async (req, res) => {
  const { id_чата, id_отправителя, текст } = req.body
  try {
    const result = await pool.query(
      'INSERT INTO Сообщения (id_чата, id_отправителя, текст) VALUES ($1, $2, $3) RETURNING *',
      [id_чата, id_отправителя, текст]
    )
    res.json(result.rows[0])
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Server error' })
  }
})

// 6. Config
app.get('/api/config', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM Конфигурация')
    const config = {}
    result.rows.forEach(row => {
      config[row.ключ] = row.значение
    })
    res.json(config)
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Server error' })
  }
})

app.listen(PORT, () => {
  console.log(`Сервер запущен на http://localhost:${PORT}`)
})
