import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { message, sessionId } = await req.json();
    
    console.log('Langflow chat request:', { message, sessionId });

    const langflowApiKey = Deno.env.get('LANGFLOW_API_KEY');
    const langflowUrl = Deno.env.get('LANGFLOW_URL');
    
    if (!langflowApiKey) {
      console.error('LANGFLOW_API_KEY not found in environment');
      throw new Error('Langflow API key not configured');
    }

    if (!langflowUrl) {
      console.error('LANGFLOW_URL not found in environment');
      throw new Error('Langflow URL not configured');
    }

    console.log('Making request to Langflow API...');
    
    const response = await fetch(`${langflowUrl}${langflowUrl.includes('?') ? '&' : '?'}x-api-key=${langflowApiKey}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        input_value: message,
        output_type: 'chat',
        input_type: 'chat',
        tweaks: {
          "ChatInput-wjzWX": {
            "session_id": sessionId
          },
          "Prompt-JQhcx": {},
          "ChatOutput-h9a2B": {},
          "AstraVectorStoreComponent-HnCVV": {},
          "ParseData-XuAxI": {},
          "SplitText-5JKJb": {},
          "File-8OoWK": {},
          "OpenAIEmbeddings-3vBPg": {},
          "OpenAI-iWU6b": {}
        },
        session_id: sessionId
      }),
    });

    if (!response.ok) {
      console.error('Langflow API error:', response.status, response.statusText);
      const errorText = await response.text();
      console.error('Error response:', errorText);
      throw new Error(`Langflow API error: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    console.log('Langflow API response:', data);

    // Extract message from Langflow response
    let fullMessage = "";
    if (data.outputs && data.outputs[0] && data.outputs[0].outputs && data.outputs[0].outputs[0]) {
      const output = data.outputs[0].outputs[0];
      fullMessage = output.messages?.[0]?.message || output.results?.message?.text || "No response from API";
    } else if (data.message) {
      fullMessage = data.message;
    } else {
      fullMessage = JSON.stringify(data);
    }

    console.log('Extracted full message:', fullMessage.substring(0, 100) + '...');

    return new Response(JSON.stringify({ 
      message: fullMessage,
      success: true 
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Error in langflow-chat function:', error);
    return new Response(JSON.stringify({ 
      error: error.message,
      details: 'Failed to process chat request'
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});