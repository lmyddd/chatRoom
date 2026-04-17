const dbeserver = require('../dao/dbserver')

// 获取好友列表
exports.getFriend = function (req,res) {
    const {uid,state} = req.body
    dbeserver.getUsers(uid,state,res)
}

// 获取最后一条信息
exports.getLastMsg = function (req,res) {
    const {uid,fid} = req.body
    dbeserver.getOneMsg(uid,fid,res)
}

// 获取未读消息数
exports.unReadMsg = function (req,res) {
    const {uid,fid} = req.body
    dbeserver.unReadMsg(uid,fid,res)
}

// 一对一消息状态修改
exports.updateMsg = function (req,res) {
    const {uid,fid} = req.body
    dbeserver.updateMsg(uid,fid,res)
}

// 获取群列表
exports.getGroup = function (req,res) {
    const {uid} = req.body
    dbeserver.getGroup(uid,res)
}

// 获取最后一条群信息
exports.getGroupLastMsg = function (req,res) {
    const {gid} = req.body
    dbeserver.getOneGroupMsg(gid,res)
}

// 群消息状态修改
exports.updateGroupMsg = function (req,res) {
    const {uid,gid} = req.body
    dbeserver.updateGroupMsg(uid,gid,res)
}

