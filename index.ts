import { Command } from "@langchain/langgraph";
import SupportManager from "./support-agent.js";
import * as readline from "readline";

const rl = readline.createInterface({
   input: process.stdin,
   output: process.stdout
});

// Initialize the singleton manager
const supportManager = SupportManager.getInstance();
const threadid =  `thread-${Math.random().toString(36).substring(2, 15)}`;

async function runGraph() {
   
   let result:any=await supportManager.invoke({}, threadid);
   while (result["__interrupt__"]) {
      // Handle the interrupt
      const value = await new Promise<string>((resolve) => {
         rl.question(result["__interrupt__"][0].value.prompt + " ", resolve);
      });

      // Resume the graph with the human's input
      result = await supportManager.invoke(new Command({ resume: value }), threadid);
   }

   console.log("Ticket submitted:", result);
   rl.close();
}

runGraph().catch((error) => {
   console.error("Error running graph:", error);
   rl.close();
});



