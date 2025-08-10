import { MemorySaver, Annotation, interrupt, StateGraph } from "@langchain/langgraph";

// Define the graph state
const StateAnnotation = Annotation.Root({
   prompt: Annotation<string>(), // This is not used in this example, but can be useful for prompts
   // Define the state properties with their types
   title: Annotation<string>(),
   description: Annotation<string>(),
   expedite: Annotation<boolean>(),
   ticket_id: Annotation<string>(),
});

function askTitle(state: typeof StateAnnotation.State) {
   const value = interrupt(
      // Any JSON serializable value to surface to the human.
      // For example, a question or a piece of text or a set of keys in the state
      {
         prompt: "Please enter the title of the issue.",
         title: state.title
      }
   );
   return {
      // Update the state with the human's input
      title: value
   };
}

function askDescription(state: typeof StateAnnotation.State) {
   const value = interrupt(
      // Any JSON serializable value to surface to the human.
      // For example, a question or a piece of text or a set of keys in the state
      {
         prompt: "Please enter the description of the issue.",
         description: state.description
      }
   );
   return {
      // Update the state with the human's input
      description: value
   };
}

function askExpedite(state: typeof StateAnnotation.State) {
   const value = interrupt(
      // Any JSON serializable value to surface to the human.
      // For example, a question or a piece of text or a set of keys in the state
      {
         prompt: "Do you want to expedite this ticket? (yes/no)",
         expedite: state.expedite
      }
   );
   return {
      // Update the state with the human's input
      expedite: value.toLowerCase() === "yes"
   };
}

function submitTicket(state: typeof StateAnnotation.State) {
   // This is where you would submit the ticket to an external system.
   // For this example, we will just return the state.
   return {
      ticket_id: `ticket-${Math.random().toString(36).substring(2, 15)}`,
   };
}
// Build the graph



//---------------
/*
I need a singleton which can instantiate the graph and manage its state.
This singleton must initialize a single memorSaver, and  when getting instance it should only 
reply with a thread_id and publish a method to invoke the graph.
*/

class SupportManager {
   private static instance: SupportManager;
   private checkpointer: MemorySaver;
   private graph;

   private workflow = new StateGraph(StateAnnotation)
   // Add the human-node to the graph
   .addNode("askTitle", askTitle)
   .addNode("askDescription", askDescription)
   .addNode("askExpedite", askExpedite)
   .addNode("submitTicket", submitTicket)
   .addEdge("__start__", "askTitle")
   .addEdge("askTitle", "askDescription")
   .addEdge("askDescription", "askExpedite")
   .addEdge("askExpedite", "submitTicket")
   .addEdge("submitTicket", "__end__");


   private constructor() {
      this.checkpointer = new MemorySaver();
      this.graph = this.workflow.compile({
         checkpointer: this.checkpointer
      });
   }

   public static getInstance(): SupportManager {
      if (!SupportManager.instance) {
         SupportManager.instance = new SupportManager();
      }
      return SupportManager.instance;
   }

   public async invoke(input: any, thread_id:string): Promise<any> {
      const threadConfig = { configurable: { thread_id } };
      return this.graph.invoke(input, threadConfig);
   }
}

export default SupportManager;
