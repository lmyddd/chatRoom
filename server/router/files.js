const multer  = require('multer')
const path = require('path')
const fs = require('fs') // 添加fs模块

const dataRoot = path.join(__dirname, '../data')

// 确保目录存在
function ensureDir(dirPath, cb) {
    try {
        fs.mkdirSync(dirPath, { recursive: true, mode: 0o755 })
        cb(null, dirPath)
    } catch (_err) {
        cb(new Error('目录创建失败'))
    }
}

// 规范化并验证子路径，防止目录遍历攻击
function normalizeSubPath(inputPath = '') {
    const normalized = String(inputPath)
        .trim()
        .replace(/\\+/g, '/')
        .replace(/^\/+|\/+$/g, '')

    if (!normalized || normalized.includes('..')) {
        throw new Error('非法路径')
    }
    return normalized
}

// 转换为可公开访问的文件信息
function toPublicFile(file, req) {
    const relativePath = path.relative(dataRoot, file.path).replace(/\\/g, '/') // 相对路径
    const host = `${req.protocol}://${req.get('host')}` // 协议头和域名

    return {
        originalName: file.originalname,
        filename: file.filename,
        size: file.size,
        relativePath,
        url: `${host}/${relativePath}`, // 可公开的访问路径
        path: file.path // 文件路径
    }
}

// 清理旧版本的头像文件
function cleanupOlderAvatarVersions(userId, keepFilename) {
    if (!userId || !keepFilename) {
        return
    }

    const userDir = path.join(dataRoot, 'avatar', String(userId))
    fs.readdir(userDir, (err, files) => {
        if (err || !Array.isArray(files)) {
            return
        }

        files
            .filter(name => name !== keepFilename)
            .forEach(name => {
                const filePath = path.join(userDir, name)
                fs.unlink(filePath, () => {})
            })
    })
}

// -----文件存储规则------
const storage = multer.diskStorage({
    destination: (req, _, cb) => {
        try {
            const url = normalizeSubPath(req.body.url)
            const targetDir = path.join(dataRoot, url)
            ensureDir(targetDir, cb)
        } catch (err) {
            cb(err)
        }
    },
    filename: (_, file, cb) => {
        const ext = path.extname(file.originalname)
        const uniqueSuffix = `${Date.now()}-${Math.random().toString(36).slice(2)}`
        cb(null, `${uniqueSuffix}${ext}`)
    }
})

const avatarStorage = multer.diskStorage({
    destination: (req, _, cb) => {
        try {
            const userId = String(req.body.userId || '').trim()
            if (!userId) {
                return cb(new Error('缺少用户ID'))
            }
            const targetDir = path.join(dataRoot, 'avatar', userId)
            ensureDir(targetDir, cb)
        } catch (_err) {
            cb(new Error('头像目录创建失败'))
        }
    },
    filename: (_, file, cb) => {
        const ext = path.extname(file.originalname)
        const uniqueSuffix = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
        cb(null, `avatar-${uniqueSuffix}${ext}`)
    }
})

const groupAvatarStorage = multer.diskStorage({
    destination: (req, _, cb) => {
        try {
            const userId = String(req.body.userId || '').trim()
            if (!userId) {
                return cb(new Error('缺少用户ID'))
            }
            const targetDir = path.join(dataRoot, 'avatar', 'group', userId)
            ensureDir(targetDir, cb)
        } catch (_err) {
            cb(new Error('群头像目录创建失败'))
        }
    },
    filename: (_, file, cb) => {
        const ext = path.extname(file.originalname)
        const uniqueSuffix = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
        cb(null, `group-avatar-${uniqueSuffix}${ext}`)
    }
})

// -----文件储存配置------
const upload = multer({
    storage,
    limits: {
        fileSize: 20 * 1024 * 1024,
        files: 10 // 最大文件数量
    }
})

const avatarUpload = multer({
    storage: avatarStorage,
    limits: {
        fileSize: 5 * 1024 * 1024,
        files: 1
    },
    fileFilter: (_req, file, cb) => {
        if (file.mimetype && file.mimetype.startsWith('image/')) {
            return cb(null, true)
        }
        cb(new Error('头像只支持图片格式'))
    }
})

const groupAvatarUpload = multer({
    storage: groupAvatarStorage,
    limits: {
        fileSize: 5 * 1024 * 1024,
        files: 1
    },
    fileFilter: (_req, file, cb) => {
        if (file.mimetype && file.mimetype.startsWith('image/')) {
            return cb(null, true)
        }
        cb(new Error('群头像只支持图片格式'))
    }
})

// -----路由定义------
module.exports = function(app) {
    app.post('/files/upload', upload.array('file'), (req, res) => {
        try {
            if (!req.files || req.files.length === 0) {
                return res.status(400).json({ error: '请选择要上传的文件' })
            }

            const fileData = req.files.map(file => toPublicFile(file, req))

            res.json({
                message: '文件上传成功',
                files: fileData
            })
        } catch (error) {
            res.status(500).json({ error: error.message })
        }
    })

    app.post('/files/avatar', avatarUpload.single('avatar'), (req, res) => {
        try {
            if (!req.file) {
                return res.status(400).json({ error: '请选择头像文件' })
            }

            cleanupOlderAvatarVersions(req.body.userId, req.file.filename)

            res.json({
                message: '头像上传成功',
                file: toPublicFile(req.file, req)
            })
        } catch (error) {
            res.status(500).json({ error: error.message })
        }
    })

    app.post('/files/group-avatar', groupAvatarUpload.single('avatar'), (req, res) => {
        try {
            if (!req.file) {
                return res.status(400).json({ error: '请选择群头像文件' })
            }

            res.json({
                message: '群头像上传成功',
                file: toPublicFile(req.file, req)
            })
        } catch (error) {
            res.status(500).json({ error: error.message })
        }
    })
}