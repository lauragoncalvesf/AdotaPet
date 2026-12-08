import express from 'express';
import {resolve} from 'node:path';
import {abrir,UsuarioRepository,AnimalRepository,SolicitacaoRepository} from './repositories.ts';
import {AuthService,AnimalService,AdocaoService} from './services.ts';
import {RegraError} from './domain.ts';
const db=abrir(),users=new UsuarioRepository(db),animals=new AnimalRepository(db),requests=new SolicitacaoRepository(db);
const auth=new AuthService(db,users),animal=new AnimalService(animals,requests),adocao=new AdocaoService(db,animals,requests);
if(!users.buscarPorEmail('admin@adotapet.local'))users.salvar('Administrador','admin@adotapet.local',process.env.ADMIN_PASSWORD||'DemoAdmin123','ADMIN','');
if(!animals.listar().length&&process.env.SEED_DEMO==='1')for(const [nome,especie,raca,idade,sexo] of [['Thor','Cachorro','SRD',2,'Macho'],['Mel','Cachorro','Labrador',3,'Fêmea'],['Luna','Gato','Siamês',1,'Fêmea'],['Simba','Gato','Persa',2,'Macho'],['Pipoca','Cachorro','Poodle',1,'Fêmea'],['Mia','Gato','SRD',3,'Fêmea']])animal.cadastrar({nome,especie,raca,idade,sexo,descricao:'Animal carinhoso esperando um lar.'});
const app=express();app.use(express.json());
class AuthController { cadastrar(req:any,res:any){res.status(201).json(auth.cadastrarAdotante(req.body))} autenticar(req:any,res:any){res.json(auth.autenticar(req.body.email,req.body.senha))}}
const ac=new AuthController();app.post('/api/cadastro',ac.cadastrar);app.post('/api/login',ac.autenticar);
app.use('/api',(req:any,res,next)=>{const token=req.headers.authorization?.split(' ')[1];const s=token&&db.prepare('SELECT * FROM sessoes WHERE token=? AND expira>?').get(token,Date.now()) as any;if(!s)return res.status(401).json({erro:'Faça login'});req.usuario=users.buscarPorId(s.usuarioId);req.token=token;next()});
const admin=(req:any,res:any,next:any)=>req.usuario.perfil==='ADMIN'?next():res.status(403).json({erro:'Acesso restrito'});
const adotante=(req:any,res:any,next:any)=>req.usuario.perfil==='ADOTANTE'?next():res.status(403).json({erro:'Acesso restrito'});
app.get('/api/me',(req:any,res)=>res.json(req.usuario));app.post('/api/logout',(req:any,res)=>{db.prepare('DELETE FROM sessoes WHERE token=?').run(req.token);res.json({ok:true})});
class AnimalController {listar(req:any,res:any){res.json(animal.listar(req.usuario.perfil==='ADMIN'))} cadastrar(req:any,res:any){res.status(201).json(animal.cadastrar(req.body))} atualizar(req:any,res:any){res.json(animal.atualizar(Number(req.params.id),req.body))} excluir(req:any,res:any){animal.excluir(Number(req.params.id));res.json({ok:true})}}
const an=new AnimalController();app.get('/api/animais',an.listar);app.post('/api/animais',admin,an.cadastrar);app.put('/api/animais/:id',admin,an.atualizar);app.delete('/api/animais/:id',admin,an.excluir);
class AdocaoController {solicitar(req:any,res:any){res.status(201).json(adocao.solicitar(req.usuario.id,Number(req.body.animalId),req.body.justificativa))} listar(req:any,res:any){res.json(adocao.listar(req.usuario.id,req.usuario.perfil==='ADMIN').map(p=>({...p,animal:animals.buscarPorId(p.animalId),adotante:users.buscarPorId(p.adotanteId)})))}}
const ad=new AdocaoController();app.get('/api/solicitacoes',ad.listar);app.post('/api/solicitacoes',adotante,ad.solicitar);
app.post('/api/solicitacoes/:id/cancelar',adotante,(req:any,res)=>res.json(adocao.cancelar(Number(req.params.id),req.usuario.id)));
for(const op of ['iniciarAvaliacao','aprovar','rejeitar','concluir'] as const)app.post('/api/solicitacoes/:id/'+op,admin,(req:any,res)=>res.json(adocao[op](Number(req.params.id),req.usuario.id,req.body?.observacao||'')));
app.use('/api',(_req,res)=>res.status(404).json({erro:'Rota inexistente'}));app.use(express.static(resolve('frontend/dist')));app.use((err:any,_req:any,res:any,_next:any)=>{if(err instanceof RegraError)return res.status(400).json({erro:err.message});console.error(err);res.status(500).json({erro:'Erro interno'})});
app.listen(Number(process.env.PORT||3001), '127.0.0.1',()=>console.log('AdotaPet API: http://localhost:3001'));
