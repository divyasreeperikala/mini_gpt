import { getGPTReply } from "./gpt.js";

const question = "Explain image compression in simple words";

getGPTReply(question).then((reply) => {
  console.log("GPT Reply:\n", reply);
});
