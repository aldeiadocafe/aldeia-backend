const express = require("express");
const bcrypt = require('bcryptjs');
const router = express.Router();

const User = require("../models/User");
const { connectDB } = require("../db/connectDB");

// Criar
router.post("/", async(req, res) => {

    await connectDB()

    // 1. Gerar salt e hash (10 é o custo padrão/recomendado)
    const hashedPassword = await bcrypt.hash(req.body.senha, 10);

    const dtDesligamento = new Date(req.body.dataDesligamento).toISOString().split('T')[0]

    let user = new User({
        email:              req.body.email.toUpperCase(),
        nome:               req.body.nome.toUpperCase(),
        login:              req.body.login.toUpperCase(),
        senha:              hashedPassword,
        telefone:           req.body.telefone,
        situacao:           req.body.situacao ? req.body.situacao.toUpperCase() : 'ATIVO',
        empresas:           req.body.empresas,
        permissions:        req.body.permissions,
        horarioTrabalho:    req.body.horarioTrabalho,
        horarioIntervalo:   req.body.horarioIntervalo,
        valeTransporte:     req.body.valeTransporte,
        valeRefeicao:       req.body.valeRefeicao,
        cartaoOnibus:       req.body.cartaoOnibus,
        dataDesligamento:   dtDesligamento,
        visualizarEscalas:  req.body.visualizarEscalas,
        usuarioCriacao:     req.body.usuarioCriacao,
        dataCriacao:        new Date()

    });

    //Verificar se já existe
    const userVerifica = await User.find({login: req.body.login});
    if(userVerifica.length != 0) 
//        return res.status(404).send("Login já cadastrado!");
        return res.status(404).json({
            success: false,
            message: "Login já cadastrado!"
        });

    user = await user.save();

    if(!user) return res.status(400).send("Usuário não pode ser criado!");

    res.send(user);

//    res.send("teste")
});

router.get('/', async(req, res) => {

    await connectDB()

    const { email, login } = req.query; // Pega os parâmetros da URL
    const filter = {};

    if (email)  filter.email    = email.toUpperCase();
    if (login)  filter.login    = login.toUpperCase();

    const userList = await User.find(filter)
                               .populate([
                                   { path: "empresas" },
                                   { path: 'usuarioCriacao',   select: 'login email nome'},
                                   { path: 'usuarioAlteracao', select: 'login email nome'},
                               ])
                                .sort({nome: 1})
    if(userList.length === 0) {

//        return res.status(404).json({message: "Usuario não encontrado."});        
        return res.status(404).json({
            success: false,
            message: "Usuário não encontrado."
        });

    };

    return res.status(200).send(userList);

});

router.get("/:id", async (req, res) => {

    await connectDB()
    const user = await User.findById(req.params.id)
                            .populate([
                                { path: "empresas" },
                                { path: 'usuarioCriacao',   select: 'login email nome'},
                                { path: 'usuarioAlteracao', select: 'login email nome'}
                            ])


    if (!user) {
//        return res.status(404).json({message: "Usuário com Id não encontrado."});        
        return res.status(404).json({
            success: false,
            message: "Usuário com ID não encontrado."
        });

    };
    return res.status(200).send(user);

});

router.put("/:id", async(req, res) => {

    await connectDB()

    //Verificar se já existe
    const userVerifica = await User.find({login: req.body.login});
    if(userVerifica.length != 0 && userVerifica[0]._id.toString() !== req.params.id) {
//        return res.status(404).send("Login já cadastrado!");
        return res.status(404).json({
            success: false,
            message: "Login já cadastrado."
        });
    }

    const updateData = req.body;

    updateData.dataAlteracao    = new Date()
    updateData.usuarioAlteracao = req.body.usuarioAlteracao

    const dtDesligamento = new Date(req.body.dataDesligamento).toISOString().split('T')[0]


    if (req.body.email)             updateData.email            = req.body.email.toUpperCase();
    if (req.body.login)             updateData.login            = req.body.login.toUpperCase();
    if (req.body.nome)              updateData.nome             = req.body.nome.toUpperCase();
    if (req.body.telefone)          updateData.telefone         = req.body.telefone;
    if (req.body.situacao)          updateData.situacao         = req.body.situacao.toUpperCase();
    if (req.body.empresas)          updateData.empresas         = req.body.empresas;   
    if (req.body.permisisons)       updateData.permissions      = req.body.permissions;   
    if (req.body.horarioTrabalho)   updateData.horarioTrabalho  = req.body.horarioTrabalho;
    if (req.body.horarioIntervalo)  updateData.horarioIntervalo = req.body.horarioIntervalo;
    if (req.body.valeTransporte)    updateData.valeTransporte   = req.body.valeTransporte
    if (req.body.valeRefeicao)      updateData.valeRefeicao     = req.body.valeRefeicao
    if (req.body.cartaoOnibus)      updateData.cartaoOnibus     = req.body.cartaoOnibus
    if (dtDesligamento)             updateData.dataDesligamento = dtDesligamento
    if (req.body.visualizarEscalas) updateData.visualizarEscalas= req.body.visualizarEscalas
    
    if (req.body.senha) {
        // 1. Gerar salt e hash (10 é o custo padrão/recomendado)
        const hashedPassword = await bcrypt.hash(req.body.senha, 10);
        updateData.senha = hashedPassword;
    }
    const user = await User.findByIdAndUpdate(
        req.params.id,
        { $set: updateData },
        { new: true, runValidators: true }
    );

    if (!user) {
        return res.status(400).send("Usuário não pode ser atualizado!");
    }

    return res.send(user);

});

router.delete("/:id", (req, res) => {

    User.findByIdAndDelete(req.params.id)
        .then((user) => {
            if (user){
                return res.status(200).json({
                    success: true,
                    message: "Usuário eliminado!"
                });
            } else {
                return res.status(404).json({
                    success: false,
                    message: "Usuário não localizado!"
                });
            }
        }).catch((err) => {
            return res.status(500).json({
                success: false,
                error: err
            });
        });
});

module.exports = router;