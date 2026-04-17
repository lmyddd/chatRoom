const dbserver = require('../dao/dbserver')
const emailserver = require('../dao/emailserver')


// 注册用户
exports.signUp = function(req,res) {
    const {name,email,psw} = req.body;
    emailserver.emailSignUp(email,res)
    dbserver.buildUser(name,email,psw,res)
}

// 验证邮箱与用户名是否有效
exports.judgeValue = function (req,res) {
    const {data,type} = req.body
    dbserver.countUserValue(data,type,res)
}