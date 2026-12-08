import {randomBytes,scryptSync,timingSafeEqual} from 'node:crypto';
export enum StatusAnimal { DISPONIVEL='DISPONIVEL', RESERVADO='RESERVADO', ADOTADO='ADOTADO' }
export enum StatusSolicitacao { PENDENTE='PENDENTE', EM_AVALIACAO='EM_AVALIACAO', APROVADA='APROVADA', REJEITADA='REJEITADA', CANCELADA='CANCELADA', CONCLUIDA='CONCLUIDA' }
export class RegraError extends Error {}
export function exigir(ok:unknown,msg:string): asserts ok {if(!ok)throw new RegraError(msg)}
export abstract class Usuario {
 constructor(public id:number,public nome:string,public email:string,protected senhaHash:string){}
 validarSenha(senha:string){const [salt,hash]=this.senhaHash.split(':');return timingSafeEqual(Buffer.from(hash,'hex'),scryptSync(senha,salt,64))}
 static hash(senha:string){const salt=randomBytes(16).toString('hex');return salt+':'+scryptSync(senha,salt,64).toString('hex')}
}
export class Adotante extends Usuario {constructor(id:number,nome:string,email:string,hash:string,public telefone:string){super(id,nome,email,hash)}}
export class Administrador extends Usuario {}
export class Animal {
 constructor(public id:number, public nome:string,public especie:string,public raca:string,public idade:number,public sexo:string,public descricao:string,public status:StatusAnimal){}
 estaDisponivel(){return this.status===StatusAnimal.DISPONIVEL}
 reservar(){exigir(this.estaDisponivel(),'Animal indisponível');this.status=StatusAnimal.RESERVADO}
 disponibilizar(){exigir(this.status===StatusAnimal.RESERVADO,'Animal não reservado');this.status=StatusAnimal.DISPONIVEL}
 marcarAdotado(){exigir(this.status===StatusAnimal.RESERVADO,'Animal não reservado');this.status=StatusAnimal.ADOTADO}
}
export class SolicitacaoAdocao {
 constructor(public id:number,public adotanteId:number,public animalId:number,public justificativa:string,public status:StatusSolicitacao=StatusSolicitacao.PENDENTE,public administradorId:number|null=null,public observacao:string='',public dataSolicitacao:string=new Date().toISOString(),public dataAvaliacao:string|null=null,public dataConclusao:string|null=null){}
 estaAtiva(){return [StatusSolicitacao.PENDENTE,StatusSolicitacao.EM_AVALIACAO,StatusSolicitacao.APROVADA].includes(this.status)}
 iniciarAvaliacao(id:number){exigir(this.status===StatusSolicitacao.PENDENTE,'Pedido não pendente');this.status=StatusSolicitacao.EM_AVALIACAO;this.administradorId=id}
 aprovar(obs:string){exigir(this.status===StatusSolicitacao.EM_AVALIACAO,'Inicie a avaliação primeiro');this.status=StatusSolicitacao.APROVADA;this.observacao=obs;this.dataAvaliacao=new Date().toISOString()}
 rejeitar(obs:string){exigir([StatusSolicitacao.PENDENTE,StatusSolicitacao.EM_AVALIACAO].includes(this.status),'Pedido inelegível');this.status=StatusSolicitacao.REJEITADA;this.observacao=obs;this.dataAvaliacao=new Date().toISOString()}
 cancelar(){exigir(this.estaAtiva(),'Pedido encerrado');this.status=StatusSolicitacao.CANCELADA}
 concluir(){exigir(this.status===StatusSolicitacao.APROVADA,'Pedido não aprovado');this.status=StatusSolicitacao.CONCLUIDA;this.dataConclusao=new Date().toISOString()}
}
