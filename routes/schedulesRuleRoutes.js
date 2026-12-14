const express = require("express");
const router = express.Router();

const { connectDB } = require("../db/connectDB");

const { default: mongoose } = require("mongoose");

const ScheduleRule  = require("../models/ScheduleRule");
const Company       = require("../models/Company");
const User          = require("../models/User");
const TypeEvent = require("../models/TypeEvent");

// Criar
router.post("/", async(req, res) => {

    //Iniciar session
    const session = await mongoose.startSession()

    //Iniciar Transacao
    session.startTransaction()

    try {

        const dadosRecebidos = req.body

        if (!Array.isArray(dadosRecebidos) || dadosRecebidos.length === 0) {
            return res.status(404).json({
                success: false,
                message: "O corpo da requisição deve ser um array"
            });
        }

        //Validar empresas
        // 1. Extrair empresas únicas do array para evitar buscas repetidas
        const empresasParaVerificar = [...new Set(dadosRecebidos.map(i => i.empresa))];

        // 2. Verificar no banco de dados se essas empresas existem
        const empresasExistentes = await Company.find({
            _id: { $in: empresasParaVerificar }
            });

        if (empresasExistentes.length !== empresasParaVerificar.length) {
            return res.status(404).json({
                message: 'Uma ou mais empresas não são válidas.'
            });
        }

        //Validar usuarios
        // 1. Extrair usuarios únicas do array para evitar buscas repetidas
        const usuariosParaVerificar = [...new Set(dadosRecebidos.map(i => i.usuario))];

        // 2. Verificar no banco de dados se essas empresas existem
        const usuariosExistentes = await User.find({
            _id: { $in: usuariosParaVerificar }
            });

        if (usuariosExistentes.length !== usuariosParaVerificar.length) {
            return res.status(404).json({
                message: 'Uma ou mais usuários não são válidas.'
            });
        }

        //Validar Tipo
        const tipoEventosParaVerificar = []
        dadosRecebidos.map(dados => {

            dados.periodo?.map(per => {

                const aux = tipoEventosParaVerificar.find(t => t === per.tipoID) 
                
                if (!aux) {
                    tipoEventosParaVerificar.push(per.tipoID)
                }
            })

        })

        // 2. Verificar no banco de dados se essas tipoEvento existem
        const tipoEventosExistentes = await TypeEvent.find({
            _id: { $in: tipoEventosParaVerificar }
            });

        if (tipoEventosExistentes.length !== tipoEventosParaVerificar.length) {
            return res.status(404).json({
                success: false,
                message: 'Uma ou mais Tipo de Evento não são válidas.'
            });

        }

        const dadosAux = dadosRecebidos.map(dados => ({
            empresa:        dados.empresa,
            usuario:        dados.usuario,
            periodo:        dados.periodo,
            usuarioCriacao: dados.usuarioCriacao,
            dataCriacao:    new Date()
        }))

        // 3. Salva todo o array no MongoDB (executa as validações do Mongoose automaticamente)
        const registrosSalvos = await ScheduleRule.insertMany(dadosAux,{session});

        // Salvar todas as operações
        await session.commitTransaction()
        return res.status(200).send(registrosSalvos)

/*        
        await session.abortTransaction()
        return res.status(200).send("teste")        
*/
    } catch (error) {

        //Abortar
        await session.abortTransaction()

        return res.status(404).json({ 
                success: false,
                message: 'Erro ao gravar Regra de Escala'
            });

    } finally {

        //Finalizar a sessao
        session.endSession()
    }        

});

router.get('/', async(req, res) => {

    await connectDB()

    const scheduleRuleList = await ScheduleRule.find()
                                    .populate([
                                        { path: 'empresa'},
                                        { path: 'usuario'},
                                    ])
                                    .sort({empresa: 1, usuario: 1, dia: 1});

    if(scheduleRuleList.length === 0) {

        return res.status(404).json({message: "Regra de Escala não encontrada."});

    };

    return res.status(200).send(scheduleRuleList);

});

router.get("/:id", async (req, res) => {

    await connectDB()
    const scheduleRule = await ScheduleRule.findById(req.params.id)
                                    .populate([
                                        { path: 'empresa'},
                                        { path: 'usuario'},
                                    ])


    if (!scheduleRule) {
        return res.status(404).json({message: "Regra de Escala com Id não encontrada."});        
    };
    return res.status(200).send(scheduleRule);

});

// Atualizar Regrar
router.post("/saveRule", async(req, res) => {

    //Iniciar session
    const session = await mongoose.startSession()

    //Iniciar Transacao
    session.startTransaction()

    try {

        const schedulesRule = req.body

        if (!Array.isArray(schedulesRule)) {
            return res.status(404).json({ message: 'O corpo da requisição deve ser um array' });
        }

        // 1. Extrair empresas únicas do array para evitar buscas repetidas
        const empresasParaVerificar = [...new Set(schedulesRule.map(i => i.empresa))];

        // 2. Verificar no banco de dados se essas empresas existem
        const empresasExistentes = await Company.find({
            _id: { $in: empresasParaVerificar }
            });

        if (empresasExistentes.length !== empresasParaVerificar.length) {
            return res.status(404).json({
                message: 'Uma ou mais empresas não são válidas.'
            });
        }

        const usersParaVerificar = [...new Set(schedulesRule.map(i => i.usuario))];        
        const usersExistentes = await User.find({
            _id: { $in: usersParaVerificar }
            });
        if (usersExistentes.length !== usersParaVerificar.length) {
            return res.status(404).json({
                message: 'Uma ou mais usuários não são válidas.'
            });
        }

        await ScheduleRule.deleteMany({})

        const dadosAux = schedulesRule.map(dados => ({
            empresa:        dados.empresa,
            usuario:        dados.usuario,
            periodo:        dados.periodo,
            usuarioCriacao: dados.usuarioCriacao,
            dataCriacao:    new Date()
        }))

        // 3. Salva todo o array no MongoDB (executa as validações do Mongoose automaticamente)
        const registrosSalvos = await ScheduleRule.insertMany(dadosAux,{session});

        // Salvar todas as operações
        await session.commitTransaction()
        return res.status(200).send(registrosSalvos)

/*
          await session.abortTransaction()
        return res.status(200).send("teste")
*/        
    } catch (error) {

        //Abortar
        await session.abortTransaction()

        return res.status(404).json({ 
                success: false,
                message: 'Erro ao criar Draft de Escala'
            });

    } finally {

        //Finalizar a sessao
        session.endSession()
    }

})

router.put("/:id", async(req, res) => {

    await connectDB()

    try {
        const scheduleRule = await ScheduleRule.findByIdAndUpdate(
            req.params.id,
            {
                $set: {
                    empresa:    req.body.empresa,
                    usuario:    req.body.usuario,      
                    periodo:    req.body.periodo,
                }
            },
            {new: true, runValidators: true }    // RunValidators garante validação do schema
        );

        if (!scheduleRule) {
            return res.status(400).send("Regra de Escala não pode ser atualizada!");
        }

        return res.send(scheduleRule);

    } catch (error) {

        // ESSENCIAL: Logar o erro no terminal do servidor
        console.error("Erro no Mongoose:", error);

        // Retornar o erro para o React
        res.status(500).json({ 
            message: 'Erro ao atualizar no banco de dados', 
            error: error.message 
        });
        }

});

router.delete("/:id", (req, res) => {

    ScheduleRule.findByIdAndDelete(req.params.id)
        .then((schedule) => {
            if (schedule){
                return res.status(200).json({
                    success: true,
                    message: "Regra de Escala eliminada!"
                });
            } else {
                return res.status(404).json({
                    success: false,
                    message: "Regra de Escala não localizada!"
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