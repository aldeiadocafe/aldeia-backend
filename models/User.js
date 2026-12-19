const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
    email:      { type: String, required: true },
    nome:       { type: String, required: true },
    login:      { type: String, required: true },
    senha:      { type: String, required: true },
    telefone:   { type: String },
    situacao:   { type: String, required: true},    //Ativo, Inativo
    empresas: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Company'
    }],
    permissions:        [{ type: String }],
    horarioTrabalho:    [{ type: String}],
    horarioIntervalo:   [{ type: String}],
    valeTransporte:     { type: Number},
    valeRefeicao:       { type: Number},
    cartaoOnibus:       { type: String },
    dataDesligamento:   {type: Date},
    visualizarEscalas:  { type: Boolean},
    dataCriacao:        {type: Date},
    usuarioCriacao:     {
                            type:       mongoose.Schema.Types.ObjectId,
                            ref:        "User",
                        },
    dataAlteracao:      { type: Date },
    usuarioAlteracao:   {
                            type:       mongoose.Schema.Types.ObjectId,
                            ref:        "User",
                        },

});

module.exports = mongoose.model("User", userSchema);