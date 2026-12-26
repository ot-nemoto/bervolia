// Worker の入口。名前付きの export は handler として扱われるので、処理は scheduler.js に置く
import { run } from "./scheduler.js";

export default {
  async scheduled(controller, env) {
    await run(env, new Date(controller.scheduledTime));
  },
};
