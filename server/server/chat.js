const dbserver = require("../dao/dbserver");

exports.msg = function (req, res) {
  const { uid, fid, nowPage, pageSize } = req.body;
  dbserver.msg(uid, fid, nowPage, pageSize, res);
};

exports.groupMsg = function (req, res) {
  const { uid, gid, nowPage, pageSize } = req.body;
  dbserver.groupMsg(uid, gid, nowPage, pageSize, res);
};

exports.searchMsg = function (req, res) {
  const { uid, fid, keyword, startTime, endTime, nowPage, pageSize } = req.body;
  dbserver.searchMsg(
    uid,
    fid,
    keyword,
    startTime,
    endTime,
    nowPage,
    pageSize,
    res,
  );
};

exports.searchGroupMsg = function (req, res) {
  const { uid, gid, keyword, startTime, endTime, nowPage, pageSize } = req.body;
  dbserver.searchGroupMsg(
    uid,
    gid,
    keyword,
    startTime,
    endTime,
    nowPage,
    pageSize,
    res,
  );
};
