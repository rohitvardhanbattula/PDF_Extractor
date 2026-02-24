import cds from "@sap/cds";
import { pdf } from "pdf-to-img";
const MAX_TOKENS = 800;
const TEMPERATURE = 0.5;

const GPT_PARAMS = {
    max_tokens: MAX_TOKENS,
    temperature: TEMPERATURE,
};

export class AIService extends cds.ApplicationService {
    async init() {
        await super.init();
        this.on("extractInfoFromPDF", this.extractInfoFromPDFAction);
    }

    extractInfoFromPDFAction = async (req) => {
        const { pdfBase64 } = req.data;

        if (!pdfBase64) {
            return req.reject(400, "Please provide base64 encoded PDF content.");
        }

        try {
            console.log("Converting PDF to images for AI Vision...");
            const pdfBuffer = Buffer.from(pdfBase64, "base64");
            const document = await pdf(pdfBuffer, { scale: 1.5 });
            const messageContent = [
                { 
                    type: "text", 
                    text: "Please extract the key information, summarize the main points, and identify any important entities from the attached document pages." 
                }
            ];

            let pageCount = 0;
            for await (const imageBuffer of document) {
                pageCount++;
                const base64Image = imageBuffer.toString("base64");
                messageContent.push({
                    type: "image_url",
                    image_url: {
                        url: `data:image/png;base64,${base64Image}`
                    }
                });
            }

            console.log(`Sending ${pageCount} pages to Generative AI Hub...`);
            const response = await this.callAIProxy(messageContent);
            
            console.log(`[SUCCESS] Extracted Insights! Tokens Used: ${response.usage.total_tokens}`);
            return { text: response["choices"][0].message.content };
            
        } catch (error) {
            console.error("Error processing PDF/Vision:", error);
            return req.reject(500, "Failed to process document or communicate with AI service.");
        }
    };

    callAIProxy = async (messageContent) => {
        const openai = await cds.connect.to("GENERATIVE_AI_HUB");
        
        const payload = {
            ...GPT_PARAMS,
            messages: [
                { role: "system", content: "You are a helpful document extraction assistant." },
                { role: "user", content: messageContent } 
            ]
        };
        
        try {
            const response = await openai.send({
                query: "POST /chat/completions?api-version=2024-02-15-preview",
                data: payload,
                headers: {
                    "AI-Resource-Group": "default", 
                    "Content-Type": "application/json"
                }
            });
            
            if (!response || !response.choices) {
                throw new Error("AI response did not contain 'choices'.");
            }
            
            return response;
            
        } catch (err) {
            console.error("AI Proxy Call Failed:", err.message);
            throw err; 
        }
    };
}