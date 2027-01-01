module.exports = app => {
    const mongoose = require('mongoose')
    const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/node-vue-moba'
    mongoose.connect(uri, {
        useNewUrlParser: true,
        useUnifiedTopology: true
    })
    require('require-all')(__dirname + '/../models')
}
