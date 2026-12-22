const express = require("express");
const router = express.Router();

const { connectDB } = require("../db/connectDB");
const Schedule = require("../models/Schedule")
const DraftSchedule = require("../models/DraftSchedule");
const Company = require("../models/Company");
const User = require("../models/User");
const TypeEvent = require("../models/TypeEvent");
const { default: mongoose } = require("mongoose");
const VersionSchedule = require("../models/VersionSchedule");

// Criar Um Evento
router.post("/", async(req, res) => {

    await connectDB()

    let draft = new DraftSchedule({
        empresa:    req.body.empresa,
        usuario:    req.body.usuario,      
        tipoEvento: req.body.tipoEvento,             
        dia:        req.body.dia,
    });

    //Verificar se já existe a unidade
    const draftVerifica = await DraftSchedule.find(
        {empresa: req.body.empresa, usuario: req.body.usuario, dia:     req.body.dia}
    );
    if(draftVerifica.length != 0) 
//        return res.status(404).send("Rascunho já cadastrada");
        return res.status(404).json({
            success: false,
            message: "Rascunho já cadastrado!"
        });


    draft = await draft.save();

    if(!draft) return res.status(400).send("Rascunho não pode ser criada!");

    res.send(draft);

});

// Ativar Draft
router.post("/activateDraft", async(req, res) => {

    //Iniciar session
    const session = await mongoose.startSession()

    //Iniciar Transacao
    session.startTransaction()

    try {

        const { eventos, usuarioAtivacao } = req.body

        if (!Array.isArray(eventos)) {
//            return res.status(404).json({ message: 'O corpo da requisição deve ser um array' });
            return res.status(404).json({
                success: false,
                message: "O corpo da requisição deve ser um array"
            });

        }

        // 1. Extrair empresas únicas do array para evitar buscas repetidas
        const empresasParaVerificar = [...new Set(eventos.map(i => i.empresa))];

        // 2. Verificar no banco de dados se essas empresas existem
        const empresasExistentes = await Company.find({
            _id: { $in: empresasParaVerificar }
            });

        if (empresasExistentes.length !== empresasParaVerificar.length) {
            return res.status(404).json({
                message: 'Uma ou mais empresas não são válidas.'
            });
        }

        const usersParaVerificar = [...new Set(eventos.map(i => i.usuario))];        
        const usersExistentes = await User.find({
            _id: { $in: usersParaVerificar }
            });
        if (usersExistentes.length !== usersParaVerificar.length) {
            return res.status(404).json({
                message: 'Uma ou mais usuários não são válidas.'
            });
        }

        const tiposParaVerificar = [...new Set(eventos.map(i => i.tipoEvento))];
        const tiposExistentes = await TypeEvent.find({
            _id: { $in: tiposParaVerificar }
            });
        if (tiposExistentes.length !== tiposParaVerificar.length) {            
            return res.status(404).json({
                message: 'Uma ou mais tipos de evento não são válidas.'
            });
        }

        // 1. Buscar todos os registros da origem (use .lean() para performance)
        const registrosOrigem = await Schedule.find().lean();
        // 2. Mapear, adicionar novos campos e remover o _id original
        const novosRegistrosAux = registrosOrigem.map((schedule) => {
            const { _id, ...restoDoObjeto } = schedule; // remove o _id antigo

            return {
            ...restoDoObjeto,
            };
        });

        const novosRegistros = {
            dataAtivacao:       new Date(),
            usuarioAtivacao:    usuarioAtivacao,
            eventos:            novosRegistrosAux
        }        

        // 3. Inserir todos na nova coleção
        const resultado = await VersionSchedule.insertMany(novosRegistros, {session});        

        await Schedule.deleteMany({}, {session})

        // Preparar as operações
        const operations = eventos.map(evento => ({
            updateOne: {
                filter: { 
                    empresa:    evento.empresa,
                    usuario:    evento.usuario,
                    dia:        evento.dia                    
                },
                update: { $setOnInsert: {
                    empresa:    evento.empresa,
                    usuario:    evento.usuario,
                    tipoEvento: evento.tipoEvento,
                    dia:        evento.dia,
                    dataAtivacao:       new Date(),
                    usuarioAtivacao:    usuarioAtivacao,
                }},
                upsert: true
            }
        }))

        // Executa tudop de uma vez
        const eventosCreate = await Schedule.bulkWrite(operations, {session})

        await DraftSchedule.deleteMany({}, {session})

        // Salvar todas as operações
        await session.commitTransaction()

        // Carregar Itens criados usando os IDs retornados pelo bulkWrite
        const upsertedIds = Object.values(eventosCreate.upsertedIds);
        const eventosCriados = await Schedule.find({ _id: { $in: upsertedIds } });

        return res.status(200).send(eventosCriados)
/*        
        await session.abortTransaction()
        return res.status(200).send("teste")
*/        
    } catch (error) {

        //Abortar
        await session.abortTransaction()

        return res.status(404).json({ 
                success: false,
                message: 'Erro ao ativar Draft de Escala'
            });

    } finally {

        //Finalizar a sessao
        session.endSession()
    }

})

// Gravar todos os Eventos
router.post("/saveDraft", async(req, res) => {

    //Iniciar session
    const session = await mongoose.startSession()

    //Iniciar Transacao
    session.startTransaction()

    try {

        const eventos = req.body

        if (!Array.isArray(eventos)) {
            return res.status(404).json({ message: 'O corpo da requisição deve ser um array' });
        }

        // 1. Extrair empresas únicas do array para evitar buscas repetidas
        const empresasParaVerificar = [...new Set(eventos.map(i => i.empresa))];

        // 2. Verificar no banco de dados se essas empresas existem
        const empresasExistentes = await Company.find({
            _id: { $in: empresasParaVerificar }
            });

        if (empresasExistentes.length !== empresasParaVerificar.length) {
            return res.status(404).json({
                message: 'Uma ou mais empresas não são válidas.'
            });
        }

        const usersParaVerificar = [...new Set(eventos.map(i => i.usuario))];        
        const usersExistentes = await User.find({
            _id: { $in: usersParaVerificar }
            });
        if (usersExistentes.length !== usersParaVerificar.length) {
            return res.status(404).json({
                message: 'Uma ou mais usuários não são válidas.'
            });
        }

        const tiposParaVerificar = [...new Set(eventos.map(i => i.tipoEvento))];
        const tiposExistentes = await TypeEvent.find({
            _id: { $in: tiposParaVerificar }
            });
        if (tiposExistentes.length !== tiposParaVerificar.length) {            
            return res.status(404).json({
                message: 'Uma ou mais tipos de evento não são válidas.'
            });
        }

        await DraftSchedule.deleteMany({})

        // Preparar as operações
        const operations = eventos.map(evento => ({
            updateOne: {
                filter: { 
                    empresa:    evento.empresa,
                    usuario:    evento.usuario,
                    dia:        evento.dia                    
                },
                update: { $setOnInsert: {
                    empresa:    evento.empresa,
                    usuario:    evento.usuario,
                    tipoEvento: evento.tipoEvento,
                    dia:        evento.dia                    
                }},
                upsert: true
            }
        }))

        // Executa tudop de uma vez
        const eventosCreate = await DraftSchedule.bulkWrite(operations, {session})

        // Salvar todas as operações
        await session.commitTransaction()

        // Carregar Itens criados usando os IDs retornados pelo bulkWrite
        const upsertedIds = Object.values(eventosCreate.upsertedIds);
        const eventosCriados = await DraftSchedule.find({ _id: { $in: upsertedIds } });

        return res.status(200).send(eventosCriados)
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

// Criar Nova Escala com base na Regra de Escala
router.post("/createRule", async(req, res) => {

    //Iniciar session
    const session = await mongoose.startSession()

    //Iniciar Transacao
    session.startTransaction()

    try {

        const rule = req.body

        if (!Array.isArray(rule)) {
            return res.status(404).json({ message: 'O corpo da requisição deve ser um array' });
        }

        // 1. Extrair empresas únicas do array para evitar buscas repetidas
        const empresasParaVerificar = [...new Set(rule.map(i => i.empresa))];

        // 2. Verificar no banco de dados se essas empresas existem
        const empresasExistentes = await Company.find({
            _id: { $in: empresasParaVerificar }
            });

        if (empresasExistentes.length !== empresasParaVerificar.length) {
            return res.status(404).json({
                message: 'Uma ou mais empresas não são válidas.'
            });
        }

        const usersParaVerificar = [...new Set(rule.map(i => i.usuario))];        
        const usersExistentes = await User.find({
            _id: { $in: usersParaVerificar }
            });
        if (usersExistentes.length !== usersParaVerificar.length) {
            return res.status(404).json({
                message: 'Uma ou mais usuários não são válidas.'
            });
        }

        const tiposParaVerificar = [...new Set(rule.map(i => i.tipoEvento))];
        const tiposExistentes = await TypeEvent.find({
            _id: { $in: tiposParaVerificar }
            });
        if (tiposExistentes.length !== tiposParaVerificar.length) {            
            return res.status(404).json({
                message: 'Uma ou mais tipos de evento não são válidas.'
            });
        }
//bispo
        const allSchedule = await Schedule.find()
        const allDraft = await DraftSchedule.find()

        const mapaUnico = new Map();

        // Função auxiliar para gerar a chave única
        // Nota: Se o campo 'dia' for um objeto Date do Mongoose, converta para string (ex: .toISOString().split('T')[0])
        const gerarChave = (item) => {
            const diaFormatado = item.dia instanceof Date 
                ? item.dia.toISOString().split('T')[0] 
                : String(item.dia);

            return `${item.empresa}_${item.usuario}_${diaFormatado}`;
        };

        // Função para inserir ou sobrescrever no Map
        const adicionarOuSobrescrever = (lista) => {
            lista.forEach((item) => {
                // Se vier direto do Mongoose (Document), garante que é um objeto JS puro
                const objetoLimpo = item.toObject ? item.toObject() : item;
                const chave = gerarChave(objetoLimpo);

                mapaUnico.set(chave, objetoLimpo);
            });
        };

        // A ordem de execução define quem sobrescreve quem:
        adicionarOuSobrescrever(allSchedule); // 1º: Base
        adicionarOuSobrescrever(allDraft);    // 2º: Sobrepõe allSchedule
        adicionarOuSobrescrever(rule);        // 3º: Sobrepõe o resultado anterior

        const salvarDados = Array.from(mapaUnico.values())

        await DraftSchedule.deleteMany({})

        // Preparar as operações
        const operations = salvarDados.map(evento => ({
            updateOne: {
                filter: { 
                    empresa:    evento.empresa,
                    usuario:    evento.usuario,
                    dia:        evento.dia                    
                },
                update: { $setOnInsert: {
                    empresa:    evento.empresa,
                    usuario:    evento.usuario,
                    tipoEvento: evento.tipoEvento,
                    dia:        evento.dia                    
                }},
                upsert: true
            }
        }))

        // Executa tudop de uma vez
        const eventosCreate = await DraftSchedule.bulkWrite(operations, {session})

        // Salvar todas as operações
        await session.commitTransaction()

        // Carregar Itens criados usando os IDs retornados pelo bulkWrite
        const upsertedIds = Object.values(eventosCreate.upsertedIds);
        const eventosCriados = await DraftSchedule.find({ _id: { $in: upsertedIds } });

        return res.status(200).send(eventosCriados)
/*
        await session.abortTransaction()
        return res.status(200).send(chaveAllDraft)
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

router.get('/', async(req, res) => {

    await connectDB()

    const { empresa, usuario, tipoEvento } = req.query; // Pega os parâmetros da URL
    const filter = {};

    if (empresa)    filter.empresa      = empresa;
    if (usuario)    filter.usuario      = usuario;
    if (tipoEvento) filter.tipoEvento   = tipoEvento;

    
    const draftList = await DraftSchedule.find(filter)
                                    .populate([
                                        { path: 'empresa'},
                                        { path: 'usuario'},
                                        { path: 'tipoEvento'}
                                    ])
                                    .sort({empresa: 1, usuario: 1, dia: 1});

    if(draftList.length === 0) {

        return res.status(404).json({message: "Rascunho não encontrada."});

    };

    return res.status(200).send(draftList);

});

router.get("/:id", async (req, res) => {

    await connectDB()
    const draft = await DraftSchedule.findById(req.params.id)
                                    .populate([
                                        { path: 'empresa'},
                                        { path: 'usuario'},
                                        { path: 'tipoEvento'}
                                    ])


    if (!draft) {
        return res.status(404).json({message: "Rascunho com Id não encontrado."});        
    };
    return res.status(200).send(draft);

});

router.put("/:id", async(req, res) => {

    await connectDB()

    try {
        const draft = await DraftSchedule.findByIdAndUpdate(
            req.params.id,
            {
                $set: {
                    empresa:    req.body.empresa,
                    usuario:    req.body.usuario,      
                    tipoEvento: req.body.tipoEvento,             
                    dia:        req.body.dia,
                }
            },
            {new: true, runValidators: true }    // RunValidators garante validação do schema
        );

        if (!draft) {
            return res.status(400).send("Rascunho não pode ser atualizada!");
        }

        return res.send(draft);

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

    DraftSchedule.findByIdAndDelete(req.params.id)
        .then((draft) => {
            if (draft){
                return res.status(200).json({
                    success: true,
                    message: "Rascunho eliminada!"
                });
            } else {
                return res.status(404).json({
                    success: false,
                    message: "Rascunho não localizada!"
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