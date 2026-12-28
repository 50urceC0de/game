import {action} from './api/room.js'
export async function startRoom(code,tokens){
 for(const [i,token] of tokens.entries())
  await action({op:'ready',code,token,asset:i%6,confirmed:true})
 return action({op:'start',code,token:tokens[0]})
}
