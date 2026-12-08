import {randomBytes} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {Animal,StatusAnimal,StatusSolicitacao,SolicitacaoAdocao,exigir} from './domain.ts';
import {UsuarioRepository,AnimalRepository,SolicitacaoRepository} from './repositories.ts';
const str=(v:unknown)=>typeof v==='string'?v.trim():'';
export class AuthService {
 constructor(private db:DatabaseSync,private usuarios:UsuarioRepository){}
 cadastrarAdotante(d:any){const nome=str(d.nome),email=str(d.email).toLowerCase(),senha=str(d.senha),telefone=str(d.telefone);exigir(nome&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)&&senha.length>=8&&telefone,'Preencha os dados; senha de no mínimo 8 caracteres');exigir(!this.usuarios.buscarPorEmail(email),'E-mail já cadastrado');return this.usuarios.buscarPorId(this.usuarios.salvar(nome,email,senha,'ADOTANTE',telefone))}
 autenticar(email:string,senha:string){const r=this.usuarios.buscarPorEmail(str(email).toLowerCase());exigir(r&&this.usuarios.entidade(r).validarSenha(str(senha)),'E-mail ou senha inválidos');const token=randomBytes(32).toString('hex');this.db.prepare('INSERT INTO sessoes VALUES(?,?,?)').run(token,r.id,Date.now()+86400000);return {token,usuario:this.usuarios.buscarPorId(r.id)}}
}
export class AnimalService {
 constructor(private animais:AnimalRepository,private pedidos:SolicitacaoRepository){}
 private dados(d:any,id=0,status=StatusAnimal.DISPONIVEL){exigir(str(d.nome)&&str(d.especie)&&str(d.raca)&&str(d.sexo)&&str(d.descricao)&&Number.isInteger(d.idade)&&d.idade>=0,'Preencha os dados do animal corretamente');return new Animal(id,str(d.nome),str(d.especie),str(d.raca),d.idade,str(d.sexo),str(d.descricao),status)}
 cadastrar(d:any){return this.animais.salvar(this.dados(d))}
 listar(admin:boolean){return admin?this.animais.listar():this.animais.listarDisponiveis()}
 atualizar(id:number,d:any){const a=this.animais.buscarPorId(id);exigir(a,'Animal inexistente');return this.animais.atualizar(this.dados(d,id,a.status))}
 excluir(id:number){exigir(this.animais.buscarPorId(id),'Animal inexistente');exigir(!this.pedidos.listarPorAnimal(id).length,'Animal possui histórico de adoção');this.animais.excluir(id)}
}
export class AdocaoService {
 constructor(private db:DatabaseSync,private animais:AnimalRepository,private pedidos:SolicitacaoRepository){}
 private trans<T>(fn:()=>T){this.db.exec('BEGIN IMMEDIATE');try{const r=fn();this.db.exec('COMMIT');return r}catch(e){this.db.exec('ROLLBACK');throw e}}
 solicitar(adotanteId:number,animalId:number,justificativa:string){return this.trans(()=>{exigir(str(justificativa),'Informe a justificativa');const a=this.animais.buscarPorId(animalId);exigir(a?.estaDisponivel(),'Animal inexistente ou indisponível');exigir(!this.pedidos.existeSolicitacaoAtiva(adotanteId,animalId),'Já existe solicitação ativa');return this.pedidos.salvar(new SolicitacaoAdocao(0,adotanteId,animalId,str(justificativa)))})}
 listar(id:number,admin:boolean){return admin?this.pedidos.listar():this.pedidos.listarPorAdotante(id)}
 private pedido(id:number){const p=this.pedidos.buscarPorId(id);exigir(p,'Solicitação inexistente');return p}
 iniciarAvaliacao(id:number,administradorId:number){const p=this.pedido(id);p.iniciarAvaliacao(administradorId);return this.pedidos.atualizar(p)}
 aprovar(id:number,administradorId:number,obs:string){return this.trans(()=>{const p=this.pedido(id),a=this.animais.buscarPorId(p.animalId)!;exigir(str(obs),'Informe as observações');a.reservar();p.aprovar(str(obs));p.administradorId=administradorId;this.animais.atualizar(a);for(const outro of this.pedidos.listarPorAnimal(a.id)){if(outro.id!==p.id&&outro.estaAtiva()){outro.rejeitar('Outra solicitação aprovada');outro.administradorId=administradorId;this.pedidos.atualizar(outro)}}return this.pedidos.atualizar(p)})}
 rejeitar(id:number,administradorId:number,obs:string){const p=this.pedido(id);exigir(p.status===StatusSolicitacao.EM_AVALIACAO&&str(obs),'Inicie avaliação e informe observações');p.rejeitar(str(obs));p.administradorId=administradorId;return this.pedidos.atualizar(p)}
 cancelar(id:number,adotanteId:number){return this.trans(()=>{const p=this.pedido(id);exigir(p.adotanteId===adotanteId,'Pedido de outro adotante');if(p.status===StatusSolicitacao.APROVADA){const a=this.animais.buscarPorId(p.animalId)!;a.disponibilizar();this.animais.atualizar(a)}p.cancelar();return this.pedidos.atualizar(p)})}
 concluir(id:number,administradorId:number){return this.trans(()=>{const p=this.pedido(id),a=this.animais.buscarPorId(p.animalId)!;p.concluir();a.marcarAdotado();this.animais.atualizar(a);return this.pedidos.atualizar(p)})}
}
