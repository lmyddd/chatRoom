const deserver = require('../dao/dbserver')

exports.signIn = function (req,res) {
    const {data,psw} = req.body;
    deserver.userMatch(data,psw,res)
}