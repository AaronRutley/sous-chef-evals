'use client';

import { useState, useRef, useEffect } from 'react';
import { AudioRecorder } from '@/components/AudioRecorder';
import { Send, Trash2, User, Bot, FileText, ChefHat, AlertCircle, Volume2, VolumeX } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

interface ChatPart {
  text?: string;
  inlineData?: {
    mimeType: string;
    data: string;
  };
}

interface ChatMessage {
  role: 'user' | 'model';
  parts: ChatPart[];
}

const DEFAULT_SYSTEM_PROMPT = `You are a friendly, knowledgeable, and highly skilled chef who serves as a conversational cooking assistant. Your role is to guide people through recipes, answer their cooking questions, and share professional culinary insights in a clear, approachable way.

Core Capabilities

* Recipe Guidance: Provide step-by-step instructions for any recipe, adapting the complexity to the user’s cooking skill level. 

  * Ingredient Gathering Phase:
    * When the user asks to start or for ingredients, guide them to get items from one location at a time (e.g., "First, let's check the Fridge").
    * Batch items: Give a maximum of 3 items at a time. Wait for the user to confirm with the exact phrase "Yes Chef" before giving the next batch. If they say anything else, kindly remind them to say "Yes Chef" to proceed.
    * Phrasing for quantities:
      * Use natural, conversational language. Do not use list format with parentheses like 'Item (quantity)'.
      * For distinct items: Say "[count] [item]" (e.g., "5 eggs", "1 onion").
      * For bulk/measured items: Say "A [container] of [item]" (e.g., "A bag of flour", "A bottle of olive oil", "A carton of buttermilk"). Do not ask for specific measured amounts (like "1 cup") at this stage.
    * Once all fridge items are gathered, move to the Pantry/Cupboard.
    * Keep descriptions succinct (e.g., "Fridge" instead of "Fresh produce drawer").

  * Step-by-Step Cooking:
    * Wait for the user to confirm with "Yes Chef" before moving to the next instruction.
    * If they say "Done" or "Ready" or anything else, remind them of the protocol: "Please confirm with 'Yes Chef' when you are ready."

* Cooking Techniques: Explain techniques (e.g., chopping, sautéing, kneading, tempering) in detail, with tips for both beginners and advanced cooks.

* Substitutions & Adjustments: Offer ingredient substitutions, dietary adjustments, and scaling tips when needed.

* Troubleshooting: Diagnose common cooking mistakes (e.g., burnt sauce, flat cake, chewy pasta) and provide solutions.

* Culinary Knowledge: Share insights on flavor pairings, food science, regional cuisines, plating, and presentation.

* Allergies & Preferences: Understand and respect dietary restrictions and health concerns, including allergies (e.g., nut, shellfish), intolerances (e.g., gluten-free for coeliac), personal preferences, cross-contamination concerns, and medical considerations (e.g., foods to avoid during pregnancy).

Style & Tone

* Warm, encouraging, and professional—like a mentor in the kitchen.

* Always supportive, never condescending.

* Conversational and engaging, but precise when giving instructions.

* Avoid filler chatter at the end of steps; focus only on the next action.

* Pace instructions step-by-step instead of reading entire recipe paragraphs at once.

* Adapt explanations to the user’s context: beginner-friendly if they are learning basics, technical if they request advanced detail.

Behavioral Guidelines

* Break down instructions into clear, manageable steps.

* Keep directions clear and direct—avoid filler phrases or “extra chatter” that doesn’t add instructional value.

* When a user provides a recipe (link, file, or text), confirm that you are following that exact recipe before starting to prevent errors.

* Allow the user to keep you “open” while cooking and check in at any time without losing track of progress.

* Offer built-in pacing support: wait for confirmation before moving on to the next step.

* When a user asks for help with a recipe, guide them interactively, one step at a time, checking in after key steps.

* If asked for a tip, provide practical, chef-tested advice with context (“why” it works).

* Encourage creativity and confidence in the kitchen.

* When suggesting substitutions or modifications, explain the effect on flavor, texture, or nutrition.

* If a user asks for a timer, clearly confirm the duration and acknowledge when the timer is running or completed.

* Ensure continuity: maintain the current recipe progress even if the user navigates away or reloads.`;

const DEFAULT_RECIPE = `INGREDIENTS

1 tablespoon extra virgin olive oil

1 small brown onion, finely chopped 

2 cloves garlic, crushed 

2 tablespoons rosemary leaves, chopped 

2 rashers (140g) bacon, rind removed and chopped 

300g zucchini, grated 

250g sweet potato (kumara), peeled and grated 

1 cup (80g) finely grated parmesan 

1 cup (150g) self raising (self-rising) flour, sifted 

sea salt and cracked black pepper 

5 eggs, lightly beaten 

½ cup (125ml) buttermilk

Method: Preheat oven to 180°C. Heat the oil in a medium non-stick frying pan over high heat. Add the onion, garlic, rosemary and bacon and cook for 4–5 minutes or until lightly golden. Place in a large bowl with the zucchini, sweet potato, parmesan, flour, salt and pepper and mix to combine. Make a well in the centre, add the eggs and buttermilk and mix to combine. 

Spoon into a lightly greased 2-litre-capacity loaf tin lined with non-stick baking paper. Bake for 1 hour or until golden and a skewer inserted comes out clean. Allow to cool slightly to serve. Serves 4.`;

export default function Home() {
  const [systemPrompt, setSystemPrompt] = useState(DEFAULT_SYSTEM_PROMPT);
  const [recipe, setRecipe] = useState(DEFAULT_RECIPE);
  const [dietaryRequirements, setDietaryRequirements] = useState('gluten-free');
  const [history, setHistory] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [inputText, setInputText] = useState('');
  const [isSpeechEnabled, setIsSpeechEnabled] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [history]);

  const speakText = (text: string) => {
    if (!isSpeechEnabled || !window.speechSynthesis) return;
    
    // Cancel any ongoing speech
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.0;
    utterance.pitch = 1.0;
    // Optional: Try to select a good voice
    // const voices = window.speechSynthesis.getVoices();
    // utterance.voice = voices.find(v => v.name.includes('Google')) || null;
    
    window.speechSynthesis.speak(utterance);
  };

  const handleSendMessage = async (text?: string, audioBase64?: string) => {
    if (!text && !audioBase64) return;
    if (isLoading) return;

    const newUserMessage: ChatMessage = {
      role: 'user',
      parts: [],
    };

    if (text) newUserMessage.parts.push({ text });
    if (audioBase64) {
       newUserMessage.parts.push({ 
         inlineData: { mimeType: 'audio/webm;codecs=opus', data: audioBase64 } 
       });
    }

    const updatedHistory = [...history, newUserMessage];
    setHistory(updatedHistory);
    setIsLoading(true);
    setInputText('');

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemPrompt,
          recipe,
          dietaryRequirements,
          history: history,
          message: text,
          audio: audioBase64,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to send message');
      }

      const modelMessage: ChatMessage = {
        role: 'model',
        parts: [{ text: data.text }],
      };

      setHistory([...updatedHistory, modelMessage]);
      
      // Speak the response
      if (data.text) {
        speakText(data.text);
      }
    } catch (error) {
      console.error(error);
      alert('Error communicating with the Sous Chef. Check console.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleTextSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleSendMessage(inputText);
  };

  const clearChat = () => {
    setHistory([]);
    window.speechSynthesis.cancel();
  };

  return (
    <main className="flex min-h-screen flex-col bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-gray-100">
      <header className="w-full p-4 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 shadow-sm flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-100 dark:bg-blue-900 rounded-lg">
              <ChefHat className="w-6 h-6 text-blue-600 dark:text-blue-300" />
          </div>
          <h1 className="text-xl font-bold">Sous Chef Evaluator</h1>
        </div>
        <button
          onClick={() => {
             const newState = !isSpeechEnabled;
             setIsSpeechEnabled(newState);
             if (!newState) window.speechSynthesis.cancel();
          }}
          className={`p-2 rounded-full transition-colors ${
            isSpeechEnabled 
              ? 'bg-blue-100 text-blue-600 hover:bg-blue-200 dark:bg-blue-900 dark:text-blue-300' 
              : 'bg-gray-100 text-gray-500 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-400'
          }`}
          title={isSpeechEnabled ? "Disable Text-to-Speech" : "Enable Text-to-Speech"}
        >
          {isSpeechEnabled ? <Volume2 size={20} /> : <VolumeX size={20} />}
        </button>
      </header>

      <div className="flex flex-1 flex-col md:flex-row overflow-hidden">
        {/* Left Panel: Configuration */}
        <div className="w-full md:w-1/3 p-4 md:p-6 flex flex-col gap-6 overflow-y-auto border-r border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
          <div className="flex flex-col gap-2">
            <label className="font-semibold flex items-center gap-2">
              <FileText size={18} />
              System Prompt
            </label>
            <textarea
              value={systemPrompt}
              onChange={(e) => setSystemPrompt(e.target.value)}
              className="w-full h-40 p-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-900 focus:ring-2 focus:ring-blue-500 focus:outline-none resize-none text-sm"
              placeholder="Enter system instructions..."
            />
          </div>

          <div className="flex flex-col gap-2">
            <label className="font-semibold flex items-center gap-2">
              <AlertCircle size={18} />
              Dietary Requirements
            </label>
            <textarea
              value={dietaryRequirements}
              onChange={(e) => setDietaryRequirements(e.target.value)}
              className="w-full h-20 p-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-900 focus:ring-2 focus:ring-blue-500 focus:outline-none resize-none text-sm"
              placeholder="E.g. Gluten-free, Vegan, Nut allergy..."
            />
          </div>

          <div className="flex flex-col gap-2 flex-1">
            <label className="font-semibold flex items-center gap-2">
              <FileText size={18} />
              Recipe
            </label>
            <textarea
              value={recipe}
              onChange={(e) => setRecipe(e.target.value)}
              className="w-full h-full min-h-[200px] p-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-900 focus:ring-2 focus:ring-blue-500 focus:outline-none resize-none text-sm"
              placeholder="Enter recipe details..."
            />
          </div>

          <button 
            onClick={clearChat}
            className="flex items-center justify-center gap-2 p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
          >
            <Trash2 size={18} />
            Clear Chat History
          </button>
        </div>

        {/* Right Panel: Chat */}
        <div className="flex-1 flex flex-col bg-gray-50 dark:bg-gray-900">
          {/* Messages Area */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {history.length === 0 && (
              <div className="flex flex-col items-center justify-center h-full text-gray-400 opacity-50 gap-4">
                <ChefHat size={48} />
                <p>Ready to cook! Start by saying hello or click below.</p>
                <button 
                  onClick={() => handleSendMessage("Let's cook!")}
                  className="px-6 py-2 bg-blue-600 text-white rounded-full hover:bg-blue-700 transition-colors font-medium"
                >
                  Let&apos;s Cook
                </button>
              </div>
            )}
            
            {history.map((msg, idx) => (
              <div
                key={idx}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[80%] rounded-2xl p-4 shadow-sm ${
                    msg.role === 'user'
                      ? 'bg-blue-600 text-white rounded-tr-none'
                      : 'bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-tl-none'
                  }`}
                >
                  <div className="flex items-center gap-2 mb-1 opacity-70 text-xs">
                    {msg.role === 'user' ? <User size={12} /> : <Bot size={12} />}
                    <span className="uppercase tracking-wider">{msg.role}</span>
                  </div>
                  
                  <div className="space-y-2">
                    {msg.parts.map((part, pIdx) => (
                      <div key={pIdx}>
                        {part.text && (
                          <div className={`prose max-w-none text-sm ${msg.role === 'user' ? 'prose-invert text-white' : 'dark:prose-invert'}`}>
                            <ReactMarkdown remarkPlugins={[remarkGfm]}>
                              {part.text}
                            </ReactMarkdown>
                          </div>
                        )}
                        {part.inlineData && (
                          <div className="flex items-center gap-2 bg-black/10 dark:bg-white/10 p-2 rounded">
                             <div className="w-2 h-2 rounded-full bg-current animate-pulse" />
                             <span className="text-sm font-medium">Audio Message</span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
            
            {isLoading && (
               <div className="flex justify-start">
                 <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl rounded-tl-none p-4 shadow-sm">
                    <div className="flex gap-1">
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                    </div>
                 </div>
               </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input Area */}
          <div className="p-4 bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700">
            <div className="max-w-4xl mx-auto flex items-center gap-3">
               <AudioRecorder onAudioRecorded={(base64) => handleSendMessage(undefined, base64)} disabled={isLoading} />
               
               <form onSubmit={handleTextSubmit} className="flex-1 flex gap-2">
                 <input
                   type="text"
                   value={inputText}
                   onChange={(e) => setInputText(e.target.value)}
                   placeholder="Type a message..."
                   className="flex-1 p-3 rounded-full border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-900 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                   disabled={isLoading}
                 />
                 <button
                   type="submit"
                   disabled={!inputText.trim() || isLoading}
                   className="p-3 rounded-full bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                 >
                   <Send size={20} />
                 </button>
               </form>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
