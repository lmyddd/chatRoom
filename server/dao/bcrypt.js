const bcrypt = require('bcrypt');

//生成hash密码
exports.encryption = function (e) {
    //生成随机数
    let salt = bcrypt.genSaltSync(10);
    //利用随机数生成hash密码
    let hash = bcrypt.hashSync(e,salt)
    return hash
}

//解密
exports.verification = function (e,hash) {
    let verif = bcrypt.compareSync(e,hash);

    return verif
}