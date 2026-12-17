/**
 * Auth SMTP Microservice
 * Handlers: POST /login/mail and POST /login/mail/verify
 */

import http from 'http'
import { MongoClient, ObjectId } from 'mongodb'
import jwt from 'jsonwebtoken'
import nodemailer from 'nodemailer'

const PORT = 3005
const MONGO_URI = process.env.MONGO_URI || 'mongodb://admin:changeme_mongo_password@mongodb:27017'
const DB_NAME = process.env.DB_NAME || '36flow'
const JWT_SECRET = process.env.JWT_SECRET || 'change-this-jwt-secret'

const transporter = nodemailer.createTransport({
  host: process.env.MAIL_HOST || 'smtp.gmail.com',
  port: parseInt(process.env.MAIL_PORT || '465'),
  secure: true,
  auth: {
    user: process.env.MAIL_USER || 'your-email@example.com',
    pass: process.env.MAIL_PASS || 'your-smtp-app-password',
  },
})

// In-memory OTP storage: email -> { code, expiresAt }
const otpStore = new Map()

let db
async function initMongo() {
  const client = new MongoClient(MONGO_URI)
  await client.connect()
  console.log('Auth SMTP connected to MongoDB')
  db = client.db(DB_NAME)
}

function generateCode() {
  return Math.floor(100000 + Math.random() * 900000).toString()
}

function parseJsonBody(req) {
  return new Promise((resolve, reject) => {
    let body = ''
    req.on('data', chunk => { body += chunk })
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {})
      } catch (e) {
        reject(e)
      }
    })
  })
}

function sendResponse(res, statusCode, data) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': '*',
    'Access-Control-Allow-Methods': '*',
  })
  res.end(JSON.stringify(data))
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    sendResponse(res, 204, {})
    return
  }

  const url = req.url

  try {
    // 1. Send Email Verification Code: POST /login/mail
    if (req.method === 'POST' && (url === '/login/mail' || url === '/api/login/mail')) {
      const { mail } = await parseJsonBody(req)
      if (!mail || !mail.includes('@')) {
        return sendResponse(res, 200, { code: 400, message: 'Invalid email address' })
      }

      const code = generateCode()
      otpStore.set(mail.toLowerCase(), {
        code,
        expiresAt: Date.now() + 5 * 60 * 1000,
      })

      // Send email via Gmail SMTP
      await transporter.sendMail({
        from: `"36Flow" <${process.env.MAIL_USER || 'vietcodsp@gmail.com'}>`,
        to: mail,
        subject: '[36Flow] Mã xác thực đăng nhập',
        text: `Mã xác thực của bạn là: ${code}. Mã có hiệu lực trong 5 phút.`,
        html: `<div style="font-family: Arial, sans-serif; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px; max-width: 500px; margin: 0 auto; background: #ffffff;">
                 <h2 style="color: #0f172a; margin-top: 0;">36Flow - Mã Xác Thực</h2>
                 <p style="color: #475569; font-size: 14px;">Bạn vừa yêu cầu mã đăng nhập hệ thống 36Flow. Đây là mã xác thực 6 chữ số của bạn:</p>
                 <div style="background: #f1f5f9; border-radius: 8px; padding: 16px; text-align: center; margin: 20px 0;">
                   <span style="font-size: 32px; font-weight: bold; letter-spacing: 6px; color: #2563eb;">${code}</span>
                 </div>
                 <p style="color: #64748b; font-size: 13px;">Mã này có hiệu lực trong vòng <strong>5 phút</strong>. Nếu không phải bạn thực hiện yêu cầu này, vui lòng bỏ qua email.</p>
               </div>`,
      })

      console.log(`Sent code ${code} to ${mail}`)
      return sendResponse(res, 200, { code: 0, message: 'Code sent successfully' })
    }

    // 2. Verify Email Code & Login: POST /login/mail/verify
    if (req.method === 'POST' && (url === '/login/mail/verify' || url === '/api/login/mail/verify')) {
      const { mail, code } = await parseJsonBody(req)
      if (!mail || !code) {
        return sendResponse(res, 200, { code: 400, message: 'Email and code are required' })
      }

      const record = otpStore.get(mail.toLowerCase())
      if (!record || record.code !== code || Date.now() > record.expiresAt) {
        return sendResponse(res, 200, { code: 400, message: 'Mã xác thực không đúng hoặc đã hết hạn' })
      }

      // Code valid -> remove from store
      otpStore.delete(mail.toLowerCase())

      // Find or create user in MongoDB
      const users = db.collection('user')
      let user = await users.findOne({ mail: mail.toLowerCase(), isDelete: { $ne: true } })

      if (!user) {
        const now = new Date()
        const result = await users.insertOne({
          name: mail.split('@')[0],
          mail: mail.toLowerCase(),
          status: 1,
          userType: 'CREATOR',
          isDelete: false,
          score: 0,
          usedStorage: 0,
          storage: { total: 524288000 },
          locale: 'en-US',
          createdAt: now,
          updatedAt: now,
        })
        user = {
          _id: result.insertedId,
          mail: mail.toLowerCase(),
          name: mail.split('@')[0],
          userType: 'CREATOR',
          status: 1,
        }
      }

      // Generate JWT Token
      const token = jwt.sign(
        { id: user._id.toString(), mail: user.mail, name: user.name },
        JWT_SECRET,
        { expiresIn: '30d' },
      )

      return sendResponse(res, 200, {
        code: 0,
        message: 'Login success',
        data: {
          token,
          userInfo: {
            id: user._id.toString(),
            _id: user._id.toString(),
            name: user.name,
            mail: user.mail,
            status: user.status,
            userType: user.userType,
          },
        },
      })
    }

    // 3. Google OAuth Login: POST /login/google
    if (req.method === 'POST' && (url === '/login/google' || url === '/api/login/google')) {
      const { credential } = await parseJsonBody(req)
      if (!credential) {
        return sendResponse(res, 200, { code: 400, message: 'Google credential is required' })
      }

      // Decode Google ID Token payload
      const payload = jwt.decode(credential)
      if (!payload || !payload.email) {
        return sendResponse(res, 200, { code: 400, message: 'Invalid Google credential' })
      }

      const mail = payload.email.toLowerCase()
      const name = payload.name || mail.split('@')[0]

      // Find or create user in MongoDB
      const users = db.collection('user')
      let user = await users.findOne({ mail, isDelete: { $ne: true } })

      if (!user) {
        const now = new Date()
        const result = await users.insertOne({
          name,
          mail,
          status: 1,
          userType: 'CREATOR',
          isDelete: false,
          score: 0,
          usedStorage: 0,
          storage: { total: 524288000 },
          locale: 'en-US',
          createdAt: now,
          updatedAt: now,
        })
        user = {
          _id: result.insertedId,
          mail,
          name,
          userType: 'CREATOR',
          status: 1,
        }
      }

      // Generate JWT Token compatible with 36flow-server
      const token = jwt.sign(
        { id: user._id.toString(), mail: user.mail, name: user.name },
        JWT_SECRET,
        { expiresIn: '30d' },
      )

      console.log(`Google login success for ${mail} (id: ${user._id})`)

      return sendResponse(res, 200, {
        code: 0,
        message: 'Google login success',
        data: {
          token,
          userInfo: {
            id: user._id.toString(),
            _id: user._id.toString(),
            name: user.name,
            mail: user.mail,
            status: user.status,
            userType: user.userType,
          },
        },
      })
    }

    sendResponse(res, 404, { code: 404, message: 'Not found' })
  } catch (err) {
    console.error('SMTP Auth Error:', err)
    sendResponse(res, 500, { code: 500, message: err.message || 'Internal server error' })
  }
})

initMongo().then(() => {
  server.listen(PORT, () => {
    console.log(`Auth SMTP microservice listening on port ${PORT}`)
  })
}).catch(console.error)
