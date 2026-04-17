const deserver = require('../dao/dbserver')

//好友申请
exports.applyFriend = function (req,res) {
    const {uid,fid,msg} = req.body
    deserver.applyFriend(uid,fid,msg,res)
}

//同意申请
exports.updateFriendState = function (req,res) {
    const {uid,fid} = req.body
    deserver.updateFriendState(uid,fid,res)
}

//拒绝或删除好友
exports.deleteFriend = function (req,res) {
    const {uid,fid} = req.body
    deserver.deleteFriend(uid,fid,res)
}

//输出好友列表
exports.showFriend = function (req,res) {
    const {uid} = req.body
    deserver.showFriend(uid,res)
}

//展示好友基本信息
exports.showFriendInfo = function (req,res) {
    const {uid} = req.body
    deserver.showFriendInfo(uid,res)
}


