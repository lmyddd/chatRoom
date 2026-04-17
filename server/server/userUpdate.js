const dbserver = require('../dao/dbserver')
const path = require('path')
const fs = require('fs')
const dbmodel = require('../model/dbmodel')

const User = dbmodel.model('User')
const dataRoot = path.join(__dirname, '../data')

function removeOldAvatar(oldImgUrl, newImgUrl) {
    if (!oldImgUrl || !newImgUrl || oldImgUrl === newImgUrl) {
        return
    }

    if (!oldImgUrl.startsWith('avatar/')) {
        return
    }

    const safeRelative = oldImgUrl.replace(/\\/g, '/').replace(/^\/+/, '')
    if (safeRelative.includes('..')) {
        return
    }

    const oldFilePath = path.join(dataRoot, safeRelative)
    if (fs.existsSync(oldFilePath)) {
        fs.unlink(oldFilePath, () => {})
    }
}

exports.userDetail = function (req,res) {
    const id = req.body.id
    dbserver.userDetail(id,res)
}

exports.updateUserInfo = function (req,res) {
    const info = req.body.info
    if (!info || !info.id) {
        return res.send({status:400})
    }

    if (!info.imgUrl) {
        return dbserver.updateUserInfo(info,res)
    }

    User.findById(info.id, { imgUrl: 1 }, function (err, user) {
        if (err) {
            return res.send({status:500})
        }

        const oldImgUrl = user && user.imgUrl ? user.imgUrl : ''

        dbserver.updateUserInfo(info, {
            send(payload) {
                if (payload && payload.status === 200) {
                    removeOldAvatar(oldImgUrl, info.imgUrl)
                }
                res.send(payload)
            }
        })
    })
}