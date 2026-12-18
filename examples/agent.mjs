// Save in company-local alongside your own offline planner.
import {serve} from '../sdk/javascript.mjs';
import {chooseAction} from './my-planner.mjs';
await serve(turn=>chooseAction(turn));
