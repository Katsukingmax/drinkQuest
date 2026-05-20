import { createClient } from 'jsr:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface DrinkSuggestion {
  name: string;
  type: string;
  alcoholType: string;
  confidence: number;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { imageUrl } = await req.json();

    if (!imageUrl) {
      return new Response(
        JSON.stringify({ error: 'Image URL is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Simulated AI drink recognition
    // In a real implementation, this would call an AI vision API
    const suggestions: DrinkSuggestion[] = generateDrinkSuggestions();

    return new Response(
      JSON.stringify({ suggestions }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

function generateDrinkSuggestions(): DrinkSuggestion[] {
  const drinkDatabase = [
    { name: 'Old Fashioned', type: 'Cocktail', alcoholType: 'whiskey', confidence: 0.85 },
    { name: 'Margarita', type: 'Cocktail', alcoholType: 'tequila', confidence: 0.82 },
    { name: 'Mojito', type: 'Cocktail', alcoholType: 'rum', confidence: 0.80 },
    { name: 'Gin & Tonic', type: 'Cocktail', alcoholType: 'gin', confidence: 0.78 },
    { name: 'Whiskey Sour', type: 'Cocktail', alcoholType: 'whiskey', confidence: 0.75 },
    { name: 'IPA Beer', type: 'Beer', alcoholType: 'beer', confidence: 0.88 },
    { name: 'Lager Beer', type: 'Beer', alcoholType: 'beer', confidence: 0.86 },
    { name: 'Red Wine', type: 'Wine', alcoholType: 'wine', confidence: 0.84 },
    { name: 'White Wine', type: 'Wine', alcoholType: 'wine', confidence: 0.83 },
    { name: 'Sake', type: 'Rice Wine', alcoholType: 'sake', confidence: 0.81 },
    { name: 'Vodka Martini', type: 'Cocktail', alcoholType: 'vodka', confidence: 0.79 },
    { name: 'Bourbon Neat', type: 'Whiskey', alcoholType: 'bourbon', confidence: 0.87 },
  ];

  // Randomly select 3-5 suggestions
  const count = Math.floor(Math.random() * 3) + 3;
  const shuffled = drinkDatabase.sort(() => 0.5 - Math.random());
  return shuffled.slice(0, count);
}
