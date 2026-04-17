const deserver = require('../dao/dbserver')

exports.searchUser = function (req,res) {
    const data = req.body.data
    deserver.searchUser(data,res)
}

exports.isFriend = function (req,res) {
    const {uid,fid} = req.body.data
    deserver.isFriend(uid,fid,res)
}

exports.searchGroup = function (req,res) {
    const data = req.body.data
    deserver.searchGroup(data,res)
}

exports.isInGroup = function (req,res) {
    const {uid,gid} = req.body.data
    deserver.isInGroup(uid,gid,res)
}

exports.findFriendState = function (req,res) {
    const {uid,fid} = req.body
    deserver.findFriendState(uid,fid,res)
}

exports.getApplyList = function (req,res) {
    const {uid,state} = req.body
    deserver.getApply(uid,state,res)
}

