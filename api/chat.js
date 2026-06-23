export default async function handler(req, res) {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    const { prompt } = req.body;
    const apiKey = process.env.OPENAI_API_KEY;

    if (!apiKey) {
        return res.status(500).json({ error: 'OpenAI API key is not configured on server variables.' });
    }

    // System orchestration rules forcing ChatGPT to return pure JSON mapping our directory tags
    const systemInstruction = `You are a strict backend tourism JSON extraction engine for Albany, Western Australia. 
    Analyze the user prompt and return a valid JSON object containing exactly two keys:
    1. "categories": An array of matched intent strings based ONLY on this list: ["cafe", "gym", "barber", "automotive", "realestate"].
    2. "reply": A short, enthusiastic conversational reply confirming what you found.
    
    Example output format:
    {
      "categories": ["cafe", "gym"],
      "reply": "Awesome! I found some great coffee spots and workout layouts for your day."
    }
    Do not output markdown block notation (like \`\`\`json). Return ONLY the raw JSON string structure.`;

    try {
        const url = "https://api.openai.com/v1/chat/completions";
        
        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`
            },
            body: JSON.stringify({
                model: "gpt-4o-mini", // Using the fast, cost-effective model
                response_format: { type: "json_object" }, // Forces OpenAI to strictly return clean JSON
                messages: [
                    { role: "system", content: systemInstruction },
                    { role: "user", content: prompt }
                ]
            })
        });

        const data = await response.json();
        
        if (data.error) {
            return res.status(500).json({ error: data.error.message });
        }

        const rawText = data.choices[0].message.content.trim();
        const cleanJson = JSON.parse(rawText);
        
        return res.status(200).json(cleanJson);
        
    } catch (error) {
        console.error(error);
        return res.status(500).json({ error: 'Failed to communicate with OpenAI endpoint.' });
    }
}
