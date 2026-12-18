import {serve} from '../../sdk/javascript.mjs';
import {decide} from './policy.mjs';
await serve(decide);
