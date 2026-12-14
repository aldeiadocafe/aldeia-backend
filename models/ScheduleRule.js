const mongoose = require("mongoose");

const periodoSchema = new mongoose.Schema({
    tipo:   { type: String },
    cor:    { type: String },
    tipoID: { type: String }
}, { _id: false})   //Evita criar um Obejct ID

const scheduleRuleSchema = new mongoose.Schema({
    empresa:    {
                    type: mongoose.Schema.Types.ObjectId,
                    ref: 'Company'
                },
    usuario:    {
                    type:       mongoose.Schema.Types.ObjectId,
                    ref:        "User",
                },
    periodo:    [ periodoSchema ],    
    dataCriacao:{type: Date},
    usuarioCriacao: {
                        type:       mongoose.Schema.Types.ObjectId,
                        ref:        "User",
                    },
    usuarioAlteracao: {
                        type:       mongoose.Schema.Types.ObjectId,
                        ref:        "User",
                    },
    dataAlteracao:{type: Date},

});

module.exports = mongoose.model("ScheduleRule", scheduleRuleSchema);