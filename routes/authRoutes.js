require('dotenv').config()    // Carrega as variáveis do .env

const express = require('express');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const User = require('../models/User'); // Modelo Mongoose
const router = express.Router();

router.post("/", async (req, res) => {

  const { login, senha } = req.body;

  let user
  
  //Verifica se é usuario Admin
  if (login.toUpperCase() === process.env.ADMIN_LOGIN
      && senha === process.env.ADMIN_PASSWORD) {

    try{ 

      //Se não existir, cria registro user
      user = await User.findOne({ login: login.toUpperCase() });

      if (!user) {

        // 1. Gerar salt e hash (10 é o custo padrão/recomendado)
        const hashedPassword = await bcrypt.hash(req.body.senha, 10);

        let user = new User({
            nome:       login.toUpperCase(),
            login:      login.toUpperCase(),
            email:      login.toUpperCase(),
            senha:      hashedPassword,
            situacao:   'ATIVO',
            permission: ['ALL']
        });

        user = await user.save();

      }

    } catch (error) {

      // ESSENCIAL: Logar o erro no terminal do servidor
      console.error("Erro no Mongoose:", error);

      // Retornar o erro para o React
      res.status(500).json({ 
          message: 'Erro ao atualizar no banco de dados', 
          error: error.message 
      });

    }

  } else {

    // 1. Verificar se usuário existe no MongoDB
    user = await User.findOne({ login: login.toUpperCase().trim() })
                    .populate([
                        { path: "empresas", select: 'nome' },
                        { path: 'usuarioCriacao',   select: 'login email nome'},
                        { path: 'usuarioAlteracao', select: 'login email nome'},
                    ])
    if (!user) return res.status(400).json({ message: 'Usuário inválido' });

    if(user.situacao !== 'ATIVO') return res.status(403).json({ message: 'Usuário inativo' });

    // 2. Validar a senha
    const validPass = await bcrypt.compare(senha, user.senha);
    if (!validPass) return res.status(400).json({ message: 'Senha inválidas' });

  }

  // 3. Gerar JWT
  const token = jwt.sign({ _id: user._id }, 
                          process.env.JWT_SECRET, 
                          { expiresIn: '1h' });
  
  // 4. Enviar token
//  res.header('auth-token', token).json({ token, user: { id: user._id, login: user.login } });
  res.header('auth-token', token).json({ token, user });

});

module.exports = router;
