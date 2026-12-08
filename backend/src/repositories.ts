import {DatabaseSync} from 'node:sqlite';
import {Animal, SolicitacaoAdocao, Usuario, Adotante, Administrador, StatusAnimal} from './domain.ts';
export function abrir(path=process.env.DB_PATH||'adotapet.sqlite'){
 const db=new DatabaseSync(path); db.exec(`PRAGMA foreign_keys=ON;
 CREATE TABLE IF NOT EXISTS usuarios(id INTEGER PRIMARY KEY,nome TEXT NOT NULL,email TEXT UNIQUE NOT NULL,senhaHash TEXT NOT NULL,perfil TEXT NOT NULL,telefone TEXT);
 CREATE TABLE IF NOT EXISTS animais(id INTEGER PRIMARY KEY,nome TEXT NOT NULL,especie TEXT NOT NULL,raca TEXT NOT NULL,idade INTEGER NOT NULL,sexo TEXT NOT NULL,descricao TEXT NOT NULL,status TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS solicitacoes(id INTEGER PRIMARY KEY,adotanteId INTEGER NOT NULL REFERENCES usuarios(id),animalId INTEGER NOT NULL REFERENCES animais(id),justificativa TEXT NOT NULL,status TEXT NOT NULL,administradorId INTEGER REFERENCES usuarios(id),observacao TEXT,dataSolicitacao TEXT,dataAvaliacao TEXT,dataConclusao TEXT);
 CREATE TABLE IF NOT EXISTS sessoes(token TEXT PRIMARY KEY,usuarioId INTEGER NOT NULL REFERENCES usuarios(id),expira INTEGER NOT NULL);`);return db
}
export class UsuarioRepository {
 constructor(private db:DatabaseSync){}
 buscarPorEmail(email:string){return this.db.prepare('SELECT * FROM usuarios WHERE email=?').get(email) as any}
 buscarPorId(id:number){return this.db.prepare('SELECT id,nome,email,perfil,telefone FROM usuarios WHERE id=?').get(id) as any}
 entidade(r:any):Usuario{return r.perfil==='ADMIN'?new Administrador(r.id,r.nome,r.email,r.senhaHash):new Adotante(r.id,r.nome,r.email,r.senhaHash,r.telefone)}
 salvar(nome:string,email:string,senha:string,perfil:string,telefone:string){return Number(this.db.prepare('INSERT INTO usuarios(nome,email,senhaHash,perfil,telefone) VALUES(?,?,?,?,?)').run(nome,email,Usuario.hash(senha),perfil,telefone).lastInsertRowid)}
}
export class AnimalRepository {
 constructor(private db:DatabaseSync){}
 private map(r:any){return new Animal(r.id,r.nome,r.especie,r.raca,r.idade,r.sexo,r.descricao,r.status)}
 buscarPorId(id:number){const r=this.db.prepare('SELECT * FROM animais WHERE id=?').get(id);return r?this.map(r):null}
 listar(){return this.db.prepare('SELECT * FROM animais ORDER BY id').all().map(r=>this.map(r))}
 listarDisponiveis(){return this.listar().filter(a=>a.estaDisponivel())}
 salvar(a:Animal){a.id=Number(this.db.prepare('INSERT INTO animais(nome,especie,raca,idade,sexo,descricao,status) VALUES(?,?,?,?,?,?,?)').run(a.nome,a.especie,a.raca,a.idade,a.sexo,a.descricao,a.status).lastInsertRowid);return a}
 atualizar(a:Animal){this.db.prepare('UPDATE animais SET nome=?,especie=?,raca=?,idade=?,sexo=?,descricao=?,status=? WHERE id=?').run(a.nome,a.especie,a.raca,a.idade,a.sexo,a.descricao,a.status,a.id);return a}
 excluir(id:number){this.db.prepare('DELETE FROM animais WHERE id=?').run(id)}
}
export class SolicitacaoRepository {
 constructor(private db:DatabaseSync){}
 private map(r:any){return new SolicitacaoAdocao(r.id,r.adotanteId,r.animalId,r.justificativa,r.status,r.administradorId,r.observacao,r.dataSolicitacao,r.dataAvaliacao,r.dataConclusao)}
 listar(){return this.db.prepare('SELECT * FROM solicitacoes ORDER BY id DESC').all().map(r=>this.map(r))}
 buscarPorId(id:number){return this.listar().find(s=>s.id===id)}
 listarPorAdotante(id:number){return this.listar().filter(s=>s.adotanteId===id)}
 listarPorAnimal(id:number){return this.listar().filter(s=>s.animalId===id)}
 existeSolicitacaoAtiva(u:number,a:number){return this.listarPorAnimal(a).some(s=>s.adotanteId===u&&s.estaAtiva())}
 salvar(s:SolicitacaoAdocao){s.id=Number(this.db.prepare('INSERT INTO solicitacoes(adotanteId,animalId,justificativa,status,observacao,dataSolicitacao) VALUES(?,?,?,?,?,?)').run(s.adotanteId,s.animalId,s.justificativa,s.status,s.observacao,s.dataSolicitacao).lastInsertRowid);return s}
 atualizar(s:SolicitacaoAdocao){this.db.prepare('UPDATE solicitacoes SET status=?,administradorId=?,observacao=?,dataAvaliacao=?,dataConclusao=? WHERE id=?').run(s.status,s.administradorId,s.observacao,s.dataAvaliacao,s.dataConclusao,s.id);return s}
}
