// Control for sim-check.mjs: the same check on the page with the caravan button broken, so sending a caravan never
// brings it any sooner. It must fail.
import { check, pageSim } from './sim-check.mjs';

const broken = pageSim().replace('sim.car.timer = 0;', 'sim.car.timer = sim.car.timer;');
if (broken === pageSim()) throw new Error('control could not find the caravan button to break');
check(broken);
console.log('control passed: sim-check cannot tell a caravan button that does nothing');
