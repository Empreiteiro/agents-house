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
    const { message, sessionId, langflowUrl, langflowApiKey } = await req.json();
    
    console.log('Langflow chat request:', { message, sessionId });

    // Use provided URL and API Key, fallback to environment variables
    const finalApiKey = langflowApiKey || Deno.env.get('LANGFLOW_API_KEY');
    const finalUrl = langflowUrl || "http://34.121.141.105:7860/api/v1/run/69ae945f-c301-4b2d-85ac-a3600e940f58?stream=false";
    
    if (!finalApiKey) {
      console.error('LANGFLOW_API_KEY not found');
      throw new Error('Langflow API key not configured');
    }

    console.log('Making request to Langflow API...');
    
    const response = await fetch(`${finalUrl}${finalUrl.includes('?') ? '&' : '?'}x-api-key=${finalApiKey}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        input_value: message,
        output_type: 'chat',
        input_type: 'chat',
        tweaks: {
          "ChatInput-wjzWX": {},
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

    return new Response(JSON.stringify(data), {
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