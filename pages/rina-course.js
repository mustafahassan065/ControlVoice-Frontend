/*
  Rina AI: "The Art of Being Irresistible"   ->   pages/rina-course.js   (ONE file)
  Dashboard + nine lessons + avatar session + summary, all on this one page. Styles: styles/RinaCourse.module.css
  - Lesson content is the LESSONS array below. Price / minutes / emails are configured in the Python file (CONFIG).
  - Media (optional, a fallback shows until uploaded):
      /public/videos/lessons/lesson-N.mp4 + lesson-N.vtt (captions)   /public/images/lessons/N.jpg
      /public/images/rina.jpg   /public/images/rina-avatar.jpg
  - Needs: NEXT_PUBLIC_API_URL (already used by the other pages) and the JWT in localStorage('token').
*/
import Head from 'next/head';
import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import s from '../styles/RinaCourse.module.css';
import RinaVoiceDemo from '../components/RinaVoiceDemo';

const API = process.env.NEXT_PUBLIC_API_URL || '';
const media = id => ({ video: `/videos/lessons/lesson-${id}.mp4`, captions: `/videos/lessons/lesson-${id}.vtt`, thumb: `/images/lessons/${id}.jpg` });


class ApiError extends Error { constructor(code, status) { super(code); this.code = code; this.status = status; } }
const describe = e => (e instanceof ApiError ? `server answered ${e.status} (${e.code})` : 'could not reach the server (check NEXT_PUBLIC_API_URL / CORS)');
async function rina(path, { method = 'GET', body, keepalive } = {}) {
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
  const r = await fetch(`${API}/rina/${path}`, {  // eslint-disable-line
    method, keepalive,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new ApiError(typeof d.detail === 'string' ? d.detail : 'error', r.status);
  return d;
}
const mmss = n => { n = Math.max(0, Math.round(n)); return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`; };
const noLive = e => !e || !e.active || (e.sessionsLeft != null ? e.sessionsLeft <= 0 : e.remainingSeconds < 60);
const mins = n => Math.floor(Math.max(0, n) / 60);
const timeLeft = ms => { if (ms <= 0) return 'expired'; const h = Math.floor(ms / 3600e3); return h >= 48 ? `${Math.floor(h / 24)} days` : h >= 1 ? `${h} hr` : `${Math.max(1, Math.floor(ms / 60e3))} min`; };

/* ═══════════ LESSON CONTENT ═══════════
   exercise markup:  >sentence to say   *word* = stress   ↑ ↓ = pitch   | or |2s = pause   #label = emotion   plain = instruction */
const LESSONS = [
  {
    id: 1, title: 'Magnetic Presence', subtitle: 'The Power of First Impressions',
    tagline: 'Make an impression before you finish your first sentence.', minutes: 10,
    secret: [
      'Have you ever wondered why some men naturally attract attention when they enter a room? It is not necessarily because they are handsome, wealthy or successful. Their appearance, movements, posture and voice communicate confidence before they reveal anything about themselves.',
      'Your voice is one of your most powerful instruments of attraction. A rushed, tense voice may communicate nervousness, while natural resonance, controlled breathing, meaningful pauses and expressive intonation can communicate confidence and warmth. You do not need to change who you are. You need to learn how to express your most attractive qualities.',
    ],
    video: {
      title: 'The first encounter',
      scene: ['A stylish young man enters an art gallery. He notices a woman looking at a painting.', 'He approaches naturally, looks at the painting and says:', '“That’s a beautiful painting. ↓”', 'Short pause.', '“What do you think of it?”', 'She turns towards him, smiles and responds. He listens attentively.'],
    },
    why: [
      ['Appearance', 'His clothes fit well, his hair is groomed and his style looks natural.'],
      ['Body language', 'His shoulders are relaxed, his movements are unhurried and his eye contact is comfortable.'],
      ['Voice', 'His timbre is naturally resonant. He breathes comfortably and does not rush his words.'],
      ['Intonation', 'His pitch falls on *painting*, completing his observation. A short pause separates it from his curious, friendly question.'],
      ['Approach', 'He begins with a shared interest rather than trying too hard to impress her.'],
    ],
    whyNote: 'Illustrative intonation pattern.',
    exercises: [
      { title: 'Find your attractive natural voice', lines: ['Relax your shoulders. Take a comfortable breath. Gently hum:', '>Mmmmm...', 'Now say:', '>Hi. It’s *nice* to meet you.', 'Repeat three times. Do not force your voice deeper.'] },
      { title: 'Sound confident', lines: ['Introduce yourself in two different ways.', '>I’m Alexander. ↑', '>I’m Alexander. ↓', 'Use your own name. Listen to how changing your pitch changes the impression.'] },
      { title: 'Recreate the scene', lines: ['Relax. Breathe. Speak naturally.', '>That’s a beautiful *painting*. ↓', '|1s', '>What do you think of it?', 'Repeat three times. Concentrate on warmth, confidence and natural curiosity.'] },
    ],
    rina: { quote: 'Imagine you’ve just noticed me at an art gallery. You find me attractive and would like to start a conversation. How would you approach me? Don’t worry about making mistakes. That’s why I’m here.', blurb: 'Rina will help you improve your vocal delivery, confidence and conversational skills through personalised feedback.', tag: 'Your private practice. Your personality. Your transformation.', after: 'After the guided practice, you can continue talking to Rina about anything you want, including your real dating experiences.' },
    remember: 'You don’t have to be the most handsome man in the room to be the most interesting one.',
  },
  {
    id: 2, title: 'Look Good. Smell Good. Sound Good.', subtitle: 'Create an attractive presence that engages the senses.',
    tagline: 'Create an attractive presence that engages the senses.', minutes: 10,
    secret: [
      'Imagine a man wearing expensive clothes and a sophisticated fragrance. Everything about his appearance communicates confidence. But the moment he begins speaking, his voice sounds tense, rushed and uncertain. His voice does not match his appearance.',
      'Attractiveness is about harmony. Well-fitting clothes, good grooming, fresh breath, a pleasant fragrance and a warm, naturally resonant voice can work together to create a memorable impression. You do not need expensive designer clothes or an exceptionally deep voice. Develop your own style and learn to communicate warmth through your natural vocal timbre.',
    ],
    video: {
      title: 'The first date',
      scene: ['A young man prepares for his date. He adjusts his shirt, checks his appearance and applies a little fragrance.', 'He arrives at a restaurant where a woman is waiting for him. He smiles and says:', '“It’s really nice to see you. ↓”', 'Short pause.', '“You look wonderful tonight. ↓”', 'She smiles warmly.'],
    },
    why: [
      ['Clothing', 'His clothes are clean, stylish and fit him perfectly.'],
      ['Grooming', 'His hair, skin, facial hair and personal hygiene demonstrate self-care.'],
      ['Fragrance', 'He uses just enough to create a pleasant impression without overwhelming others.'],
      ['Timbre', 'His voice sounds warm and relaxed rather than artificially deep.'],
      ['Intonation', 'He gently emphasises *wonderful*, expressing genuine appreciation.'],
    ],
    whyNote: 'Illustrative pitch contour showing emotional emphasis and falling intonation.',
    exercises: [
      { title: 'Develop your natural resonance', lines: ['Relax your jaw and shoulders. Take a comfortable breath and gently hum:', '>Mmmmm...', 'Now say:', '>It’s *nice* to see you.', 'Repeat three times. Concentrate on warmth rather than vocal depth.'] },
      { title: 'Add emotional expression', lines: ['Say the following sentences, emphasising the highlighted words.', '>It’s *really* nice to see you.', '>You look *wonderful* tonight.', '>I’m *glad* we could meet.', 'Imagine that you genuinely mean every word.'] },
      { title: 'Recreate the scene', lines: ['Relax. Breathe. Speak with warmth.', '>It’s really nice to see you. ↓', '|', '>You look *wonderful* tonight. ↓', 'Repeat three times. Focus on natural timbre, emotional emphasis and comfortable tempo.'] },
    ],
    rina: { quote: 'Imagine we’re going on our first date. What would you wear? How would you prepare yourself? And what would you say when you first see me? Let’s find out how charming you can be.', blurb: 'Rina will help you develop your personal presentation, vocal warmth and ability to deliver sincere compliments.', tag: 'Your private date simulation. Your personal transformation.', after: 'After the guided practice, continue your date with Rina or discuss anything you want.' },
    remember: 'Your appearance creates an impression. Your voice gives that impression a personality.',
  },
  {
    id: 3, title: 'The Voice of a Confident Man', subtitle: 'Sound like a man who knows what he wants.',
    tagline: 'Sound like a man who knows what he wants.', minutes: 10,
    secret: [
      'Have you ever noticed how some men communicate confidence without speaking loudly or trying to dominate a conversation? Their secret is often in the way they breathe, control their speaking tempo and use their intonation.',
      'When you rush your words, speak with unnecessary hesitation or repeatedly raise your pitch at the end of statements, you may sound uncertain. A relaxed, naturally resonant voice, controlled tempo and gentle falling intonation can communicate confidence and emotional stability. You don’t need to pretend to be someone else. Learn to take control of your own voice.',
    ],
    video: {
      title: 'The invitation',
      scene: ['A stylish young man and a woman are sitting at a waterfront café. They are enjoying their conversation.', 'He looks at her, smiles and says:', '“I know a beautiful place by the water. ↓”', 'Short pause.', '“I think you’d love it. ↓”', 'Short pause.', '“Would you like to have dinner there?”', 'She smiles and accepts his invitation.'],
    },
    why: [
      ['His presence', 'Relaxed shoulders, comfortable eye contact and natural movements.'],
      ['His timbre', 'Warm, masculine and naturally resonant.'],
      ['His tempo', 'He takes his time instead of rushing through the invitation.'],
      ['His pitch', 'Falling intonation gives his statements a sense of certainty.'],
      ['His attitude', 'He expresses what he wants while giving her the freedom to decide.'],
    ],
    whyNote: 'Illustrative pitch patterns. Their emotional meaning also depends on context and vocal delivery.',
    exercises: [
      { title: 'Take control of your pitch', lines: ['Say each sentence with rising and then falling intonation.', '>I know a great place. ↑', '>I know a great place. ↓', '>I have an idea. ↑', '>I have an idea. ↓', 'Listen to the difference.'] },
      { title: 'Speak without rushing', lines: ['Take a comfortable breath and pronounce:', '>I’d *really* like to see you again.', 'Keep your shoulders relaxed and your voice natural. Repeat three times.'] },
      { title: 'Recreate the scene', lines: ['#Confidence · Warmth · Intention', '>I know a beautiful place by the water. ↓', '|', '>I think you’d love it. ↓', '|', '>Would you like to have dinner there?', 'Repeat three times. Speak calmly, confidently and with genuine interest.'] },
    ],
    rina: { quote: 'Today, we’re going to discover how confident your voice can sound. Are you ready?', blurb: 'Rina will help you control your pitch, tempo and pauses so you can invite someone out with calm confidence.', tag: 'Calm. Clear. Yours.', after: 'After the guided practice, continue your conversation with Rina or discuss your real dating experiences.' },
    remember: 'A confident man is not afraid to express what he wants, and he is comfortable respecting the other person’s answer.',
  },
  {
    id: 4, title: 'The Power of Silence', subtitle: 'Sometimes, the most powerful part of a conversation is what happens between the words.',
    tagline: 'Sometimes, the most powerful part of a conversation is what happens between the words.', minutes: 10,
    secret: [
      'When a man feels nervous around a woman he likes, he may speak too quickly, fill every silence and rush from one subject to another. But silence does not have to be uncomfortable. Being comfortable with silence can communicate confidence and emotional composure.',
      'In phonetics, pauses perform an important emotional function. A well-placed pause can create anticipation, emphasise important words and give the listener time to experience their meaning. Instead of rushing to express your feelings, give your words space.',
    ],
    video: {
      title: 'A moment of connection',
      scene: ['A stylish young man and a woman are enjoying a candlelit dinner. She has just finished telling him something about her life.', 'He looks at her with genuine admiration.', '“You know…”', 'Pause.', '“One of the things I really like about you…”', 'Pause.', '“Is how you see the world. ↓”', 'She smiles. He remains comfortable in the moment without immediately adding anything.'],
    },
    why: [
      ['His appearance', 'Elegant, well-groomed and effortlessly stylish.'],
      ['His body language', 'Relaxed posture and warm eye contact.'],
      ['His pauses', 'Create anticipation and emphasise his feelings.'],
      ['His timbre', 'Warm, relaxed and personal.'],
      ['His silence', 'Gives her time to absorb the compliment and respond.'],
    ],
    whyNote: 'How meaningful pauses separate emotional thought groups.',
    exercises: [
      { title: 'Create anticipation', lines: ['Say the following sentence without a pause. Then repeat it with a pause.', '>There’s something about *you*...', '|', '>That I really like.', 'Listen to the emotional difference.'] },
      { title: 'Become comfortable with silence', lines: ['Say:', '>I’m really enjoying this evening. ↓', '|2s', 'Remain silent for two seconds. Keep your breathing relaxed. Resist the temptation to fill the silence with unnecessary words.'] },
      { title: 'Recreate the scene', lines: ['>You know...', '|', '>One of the things I really like about you...', '|', '>Is how you see the world. ↓', 'Repeat three times. Use a warm voice and natural, meaningful pauses. Avoid sounding theatrical.'] },
    ],
    rina: { quote: 'Imagine we’re having dinner together. There’s something you really like about me, but you haven’t told me yet. What would you say? Take your time. I’m listening.', blurb: 'Rina will help you develop meaningful pauses, emotional expression, vocal warmth and confidence during moments of silence.', tag: 'Let the words land.', after: 'After the guided practice, continue your romantic conversation with Rina or talk about anything you want.' },
    remember: 'Don’t rush to fill every silence. Give your words time to be felt.',
  },
  {
    id: 5, title: 'The Art of Complimenting a Woman', subtitle: 'Make her feel that you notice something special about her.',
    tagline: 'Make her feel that you notice something special about her.', minutes: 10,
    secret: [
      'A woman may receive many compliments about her appearance, but a thoughtful compliment about her personality, intelligence, creativity or sense of humour can be particularly memorable. The secret is to notice something genuine about her rather than simply repeating familiar romantic phrases.',
      'However, what you say is only part of the compliment. Your vocal timbre, sentence stress, pitch and pauses communicate your emotional attitude. A compliment delivered with a rushed or monotonous voice may sound mechanical. A warm voice, meaningful emphasis and relaxed tempo can communicate genuine admiration.',
    ],
    video: {
      title: 'More than beauty',
      scene: ['A stylish young man and a woman are visiting an art exhibition. She shares her interpretation of an unusual painting.', 'He listens with genuine interest and says:', '“I never thought of it that way. ↓”', 'Short pause.', '“You know…”', 'Short pause.', '“I really like the way you think. ↓”', 'She smiles, and their conversation continues.'],
    },
    why: [
      ['His attention', 'He listens carefully and notices something unique about her.'],
      ['His compliment', 'He appreciates her intelligence rather than focusing exclusively on her appearance.'],
      ['His timbre', 'His voice becomes warmer when expressing admiration.'],
      ['His sentence stress', 'He gently emphasises the words carrying emotional meaning.'],
      ['His pauses', 'Give the compliment a personal, spontaneous quality.'],
    ],
    whyNote: '',
    exercises: [
      { title: 'Discover emotional emphasis', lines: ['Pronounce the following sentences, gently emphasising the highlighted words.', '>You have a *beautiful* smile.', '>I love your *sense of humour*.', '>You’re *incredibly* creative.', '>I really like the *way you think*.', 'Use pitch variation and slightly longer pronunciation rather than simply speaking louder.'] },
      { title: 'Make your voice warmer', lines: ['Say:', '>There’s something about your *personality* that I really like.', 'Relax your jaw, breathe comfortably and slow down slightly. Imagine that you are speaking to someone you genuinely admire.'] },
      { title: 'Recreate the scene', lines: ['>I never thought of it that way. ↓', '|', '>You know...', '|', '>I really like the *way you think*. ↓', 'Repeat three times. Concentrate on warmth, sincerity and emotional emphasis.'] },
    ],
    rina: { quote: 'Most people notice my appearance. But I’m curious about what else you notice about me. Can you give me a compliment that has nothing to do with my looks? Let me hear how you express your admiration.', blurb: 'Rina will help you create personal compliments and improve your vocal warmth, intonation, sentence stress and emotional expression.', tag: 'Notice more. Express more. Connect naturally.', after: 'After the guided practice, continue flirting with Rina or discuss a woman you are interested in.' },
    remember: 'A memorable compliment reveals not only what you admire about a woman but also how attentively you see her.',
  },
  {
    id: 6, title: 'The Art of Flirting', subtitle: 'Turn an ordinary conversation into an exciting romantic encounter.',
    tagline: 'Turn an ordinary conversation into an exciting romantic encounter.', minutes: 10,
    secret: [
      'Have you ever wondered why some men can say something completely ordinary and make a woman smile? The secret is often not in their words but in their intonation. The same sentence can sound serious, boring, humorous or flirtatious depending on how you pronounce it.',
      'Flirting requires vocal flexibility. Playful pitch variation, expressive sentence stress, meaningful pauses and a warm vocal timbre help you move naturally between humour and romantic interest. You don’t need to memorise clever pickup lines. Learn to enjoy the conversation and express your personality through your voice.',
    ],
    video: {
      title: 'A little friendly competition',
      scene: ['A stylish young man and a woman are playing chess in an elegant lounge. She makes an unexpectedly clever move.', 'He raises his eyebrows, smiles and says:', '“Oh… really?”', 'He looks at the chessboard.', '“So you’re the dangerous one.”', 'Short pause.', '“I like that. ↓”', 'She laughs, and they continue playing.'],
    },
    why: [
      ['His presence', 'Stylish appearance, relaxed posture and a natural smile.'],
      ['His humour', 'He creates a playful moment from their shared experience.'],
      ['His pitch', 'Expressive melodic variation communicates amusement.'],
      ['His pause', 'Creates a transition from humour to romantic interest.'],
      ['His timbre', 'Becomes warmer and more personal when he says, “I like that.”'],
    ],
    whyNote: '',
    exercises: [
      { title: 'Discover your playful voice', lines: ['Say:', '>Oh, *really*?', 'Pronounce the same words with curiosity, surprise, amusement and romantic interest.', 'Notice how your vocal melody changes.'] },
      { title: 'Develop your charm', lines: ['Practise these sentences with playful intonation:', '>You’re full of *surprises*.', '>Something tells me you’re very *competitive*.', '>Now you’ve made me *curious*.', 'Keep your voice relaxed and expressive.'] },
      { title: 'Recreate the scene', lines: ['#Playful surprise', '>Oh… *really*?', '#Playful observation', '>So you’re the *dangerous* one.', '|', '#Romantic warmth', '>I like that. ↓', 'Repeat three times. Make the transition from playfulness to romantic warmth natural and noticeable.'] },
    ],
    rina: { quote: 'Let’s see how charming you can be. Imagine we’re playing chess together, and I’m winning. I think you’re going to have to work a little harder if you want to beat me. What would you say?', blurb: 'Rina will help you develop your sense of humour, vocal melody, conversational timing and ability to express romantic interest.', tag: 'Be playful. Be spontaneous. Discover your charm.', after: 'After the guided practice, continue flirting with Rina or explore your own romantic situations.', cta: 'Start flirting with Rina' },
    remember: 'Flirting is not a performance. It is a playful conversation in which two people enjoy discovering each other.',
  },
  {
    id: 7, title: 'Creating Emotional Connection', subtitle: 'Become the man she genuinely enjoys talking to.',
    tagline: 'Become the man she genuinely enjoys talking to.', minutes: 10,
    secret: [
      'Physical attraction may create initial interest, but emotional connection can make someone want to spend more time with you. A man who knows how to listen, ask interesting questions and share his own experiences can transform an ordinary conversation into something meaningful.',
      'Your voice plays an important role in this connection. Changes in vocal timbre, pitch, tempo and sentence stress allow you to express curiosity, empathy and enthusiasm. Instead of constantly thinking about what to say next, listen carefully and let your voice reflect your genuine interest.',
    ],
    video: {
      title: 'Beyond small talk',
      scene: ['A stylish young man and a woman are walking along the waterfront at sunset.', 'She tells him: “I’ve always dreamed of living somewhere by the ocean.”', 'He looks towards the water, smiles and says:', '“I can understand that. ↓”', 'Short pause.', '“What would your perfect morning there look like?”', 'She begins describing her dream with enthusiasm. He listens attentively.'],
    },
    why: [
      ['His presence', 'Relaxed, attentive and comfortable with himself.'],
      ['His curiosity', 'He asks a question that invites her to share something personal.'],
      ['His timbre', 'His warm vocal quality communicates genuine interest.'],
      ['His intonation', 'His expressive melody encourages conversation.'],
      ['His attention', 'He gives her space to speak instead of constantly talking about himself.'],
    ],
    whyNote: '',
    exercises: [
      { title: 'Express genuine curiosity', lines: ['Pronounce these questions with warm, interested intonation:', '>What makes you *really* happy?', '>What’s something you’ve always *wanted* to do?', '>Tell me *more* about that.', 'Avoid making the conversation sound like an interview.'] },
      { title: 'Become an expressive storyteller', lines: ['Imagine describing one of your favourite experiences to a woman. Begin with:', '>I’ll never forget the first time I saw…', 'Continue speaking for 30 seconds. Use changes in pitch, tempo and pauses to bring your story to life.'] },
      { title: 'Recreate the scene', lines: ['#Warm understanding', '>I can understand that. ↓', '|', '#Genuine curiosity', '>What would your *perfect morning* there look like?', 'Repeat three times. Imagine that you are genuinely interested in discovering her answer.'] },
    ],
    rina: { quote: 'Imagine we’re walking together along the ocean. We’ve been talking for a while, but I’d like to discover something more about you. Tell me about a moment in your life that made you genuinely happy. And then, let’s see what you’d like to discover about me.', blurb: 'Rina will help you develop expressive storytelling, emotional warmth, active listening and meaningful conversation.', tag: 'Go beyond small talk. Express yourself. Create connection.', after: 'After the guided practice, continue your conversation with Rina or discuss your real romantic experiences.', cta: 'Start your conversation with Rina' },
    remember: 'An interesting man has something to share. A captivating conversationalist is also genuinely interested in discovering another person.',
  },
  {
    id: 8, title: 'The Voice of Romantic Desire', subtitle: 'Learn to express attraction without losing your confidence.',
    tagline: 'Learn to express attraction without losing your confidence.', minutes: 10,
    secret: [
      'Have you ever noticed how someone’s voice changes when they speak to a person they are attracted to? Their tempo may become slower, their timbre warmer and their pauses more meaningful. The emotional quality of the voice can transform an ordinary sentence into an intimate expression of attraction.',
      'You do not need to artificially deepen your voice or memorise seductive phrases. Learn to use your natural vocal resonance, controlled breathing and expressive intonation to communicate romantic desire. The most meaningful romantic moments develop when attraction is mutual and both people feel comfortable expressing what they want.',
    ],
    video: {
      title: 'The moment of attraction',
      scene: ['A stylish young man and a woman are standing on a terrace overlooking the city at night. They have spent a wonderful evening together.', 'He looks at her, smiles gently and says:', '“I’ve been thinking about you all evening. ↓”', 'Short pause.', '“I’d really like to kiss you.”', 'Pause.', '“Would you like that?”', 'She smiles and says: “Yes.”'],
    },
    why: [
      ['His presence', 'Relaxed, elegant and emotionally composed.'],
      ['His timbre', 'Warm, soft and naturally resonant.'],
      ['His tempo', 'Slower and more personal than ordinary conversation.'],
      ['His pauses', 'Give his words emotional significance.'],
      ['His confidence', 'He expresses his desire openly while respecting her choice.'],
    ],
    whyNote: '',
    exercises: [
      { title: 'Discover your romantic voice', lines: ['Take a comfortable breath, relax your jaw and say:', '>I really enjoy being *close* to you.', 'Repeat three times, gradually introducing more vocal warmth without forcing your voice deeper.'] },
      { title: 'Express attraction naturally', lines: ['Practise the following sentences:', '>There’s something about you that *draws me in*.', '>I *love* spending time with you.', '>I’d really like to kiss you.', 'Use a relaxed tempo, natural resonance and genuine emotional expression.'] },
      { title: 'Recreate the scene', lines: ['#Warm vocal timbre', '>I’ve been thinking about you all *evening*. ↓', '|', '#Confident romantic expression', '>I’d really like to kiss you.', '|', '>Would you like that?', 'Repeat three times. Focus on warmth, emotional honesty and relaxed confidence.'] },
    ],
    rina: { quote: 'Imagine we’ve spent a wonderful evening together. There’s chemistry between us, and you’d like to express how you feel. What would you say to me? Don’t rush. Take your time. Let me hear the emotion in your voice.', blurb: 'Rina will help you develop romantic vocal expression, emotional confidence, meaningful pauses and the ability to communicate attraction naturally.', tag: 'Feel the emotion. Express your desire. Stay confident.', after: 'After the guided practice, continue your romantic conversation with Rina or discuss your personal dating experiences.', cta: 'Start your romantic conversation with Rina' },
    remember: 'Romantic confidence is the ability to express your desire without being afraid of an honest answer.',
  },
  {
    id: 9, title: 'Becoming Your Own Irresistible Man', subtitle: 'Don’t imitate another man. Become the most attractive version of yourself.',
    tagline: 'Don’t imitate another man. Become the most attractive version of yourself.', minutes: 10, final: true,
    secret: [
      'Throughout this programme, you have learned how your appearance, body language, vocal timbre, pitch, pauses and emotional expression influence the impression you create. But becoming an attractive man is not about performing a collection of techniques. It is about making these qualities a natural part of your personality.',
      'True confidence comes when you no longer need to constantly think about how you sound, how you move or what you should say next. You can be playful, confident, emotionally expressive and romantic while remaining yourself. Your voice becomes a natural expression of the man you have chosen to become.',
    ],
    video: {
      title: 'The unforgettable evening',
      scene: ['A stylish young man and a woman are walking through a beautifully illuminated city after dinner. They are laughing together.', 'He stops, looks at her and says playfully:', '“You know what the problem is?”', 'Short pause.', '“I don’t want this evening to end. ↓”', 'He smiles warmly.', '“When can I see you again?”', 'She smiles and takes his hand.'],
    },
    why: [
      ['His appearance', 'He has developed his own attractive personal style.'],
      ['His confidence', 'His movements, posture and eye contact are natural.'],
      ['His vocal timbre', 'Warm, relaxed and naturally resonant.'],
      ['His intonation', 'He moves effortlessly between playfulness and sincerity.'],
      ['His pauses', 'Create anticipation and emotional emphasis.'],
      ['His personality', 'He expresses romantic interest without pretending to be someone else.'],
    ],
    whyNote: 'This final scene combines the techniques you have developed throughout all nine lessons.',
    exercises: [
      { title: 'Discover your personal style', lines: ['Imagine meeting a woman you find attractive. Introduce yourself, begin a conversation and express genuine curiosity.', 'Speak for 30 seconds using your own words.', 'Concentrate on your posture, breathing, natural vocal timbre and confidence.'] },
      { title: 'Combine your emotional expressions', lines: ['Practise moving naturally between these four emotional states:', '#Confidence', '>I know a beautiful place.', '#Playfulness', '>You’re full of *surprises*.', '#Admiration', '>I really like the *way you think*.', '#Romantic interest', '>I’d *love* to see you again.', 'Make each sentence sound emotionally different while remaining natural.'] },
      { title: 'Recreate the final scene', lines: ['#Playful anticipation', '>You know what the *problem* is?', '|', '#Romantic sincerity', '>I don’t want this evening to end. ↓', '|', '#Confident intention', '>When can I see you again?', 'Combine everything you have learned. Make the words sound like your own.'] },
    ],
    rina: { quote: 'Look how far you’ve come. You’ve learned how to create a first impression, develop an attractive voice, flirt, give meaningful compliments and express romantic interest. Now let’s put everything together. Imagine we’ve never met before. You’ve just noticed me sitting at a beautiful café. Come and introduce yourself. Let’s see where our conversation takes us.', blurb: 'During this final session, Rina will guide you through a complete dating simulation, from your first introduction to expressing romantic interest.', tag: 'Nine lessons. One conversation. Your transformation.', after: 'This is not the end. You can continue practising with Rina whenever you want: prepare for an upcoming date, discuss your relationships, practise approaching a woman or simply enjoy a spontaneous conversation.', cta: 'Start your final date with Rina', heading: 'Your final date with Rina' },
    remember: 'Attractiveness is not a performance. It is the harmony between your personality, appearance, voice and emotional expression. Become the man you want to be.',
  },
];

/* Dashboard checklist shown on the final lesson ("Your personal transformation") */
const TRANSFORMATION = [
  'Magnetic presence', 'Personal style and grooming', 'Vocal confidence', 'The power of silence',
  'Meaningful compliments', 'Playful flirting', 'Emotional connection', 'Romantic expression', 'Authentic personal identity',
];



/* ═══════════ SMALL PIECES ═══════════ */
function Img({ src, className, alt = '' }) {
  const [ok, setOk] = useState(true);
  return ok ? <img src={src} alt={alt} className={className} onError={() => setOk(false)} loading="lazy" />
    : <div className={`${className} ${s.imgFallback}`} role="img" aria-label={alt} />;
}

function fmt(str) {
  return str.split(/(\*[^*]+\*)/).map((p, i) => {
    if (p.startsWith('*') && p.endsWith('*')) return <mark key={i} className={s.stress}>{p.slice(1, -1)}</mark>;
    return <Fragment key={i}>{p.split(/([↑↓])/).map((q, j) => (q === '↑' || q === '↓' ? <span key={j} className={s.arrow}>{q}</span> : q))}</Fragment>;
  });
}

function Line({ t }) {
  if (t.startsWith('>')) return <p className={s.say}>{fmt(t.slice(1))}</p>;
  if (t.startsWith('#')) return <p className={s.label}>{t.slice(1)}</p>;
  const m = /^\|(\d+)?s?$/.exec(t);
  if (m) return <p className={s.pause}><i /><i /><i /> Pause{m[1] ? ` ${m[1]} sec` : ''}</p>;
  return <p className={s.instr}>{t}</p>;
}

function Film({ lesson, onPlay }) {
  const m = media(lesson.id);
  const [missing, setMissing] = useState(false);
  const v = useRef(null);
  return (
    <div className={s.film}>
      {missing ? (
        <div className={s.filmFallback}>
          <Img src={m.thumb} className={s.filmPoster} alt="" />
          <div className={s.filmScene}><p className={s.kicker}>Cinematic film · about 25 seconds</p>{lesson.video.scene.map((t, i) => <p key={i}>{fmt(t)}</p>)}</div>
        </div>
      ) : (
        <video ref={v} className={s.video} controls playsInline preload="metadata" poster={m.thumb} onPlay={onPlay}>
          <source src={m.video} type="video/mp4" onError={() => setMissing(true)} />
          <track kind="subtitles" src={m.captions} srcLang="en" label="English" default />
        </video>
      )}
      {!missing && <button className={s.ghost} onClick={() => { if (v.current) { v.current.currentTime = 0; v.current.play(); } }}>Replay</button>}
      {missing && <p className={s.small}>The film for this lesson will appear here once it is uploaded.</p>}
    </div>
  );
}

const Spinner = ({ text }) => <div className={s.centerPanel}><div className={s.spinner} />{text && <p className={s.lead}>{text}</p>}</div>;

/* ═══════════ LIVE SESSION (Tavus avatar runs inside this page) ═══════════ */
const ERR = {
  consent_required: 'Please tick the consent box to continue.',
  no_access: 'Your access has ended. Unlock the programme to keep practising.',
  locked: 'This lesson is not included in your plan.',
  plan_limit: 'This option is part of the full programme.',
  session_active: 'You already have a live session open (maybe in another tab). End it first.',
  no_sessions: 'You have used all the live sessions included in your pass.',
  no_minutes: 'You have no live coaching minutes left.',
  avatar_unavailable: 'Rina could not connect just now. Your allowance was not used. Please try again in a minute.',
};
const CHOICES = [
  { mode: 'continue', label: 'Continue practising this lesson' },
  { mode: 'real', label: 'Practise a real dating situation', free: true },
  { mode: 'prepare', label: 'Prepare for an upcoming date', free: true },
  { mode: 'someone', label: 'Discuss someone I’m interested in', free: true },
  { mode: 'free', label: 'Talk to Rina about anything', free: true },
];

function LiveSession({ lessonId, me, refresh, onNext, nextLabel, quote, cta, practised = true, line = null, autoStart = false }) {
  const info = me.ent;
  const [phase, setPhase] = useState('idle'); // idle | starting | live | ending | summary
  const [consent, setConsent] = useState(!!me.consent);
  const [sess, setSess] = useState(null);
  const [left, setLeft] = useState(0);
  const [out, setOut] = useState(null);
  const [err, setErr] = useState('');
  const ref = useRef({});
  const fullLink = me.plans.find(p => p.key === 'full')?.stripeLink;
  const blocked = !info || !info.active ? 'ended' : info.sessionsLeft != null ? (info.sessionsLeft <= 0 ? 'sessions' : null) : info.remainingSeconds < 60 ? 'minutes' : null;

  const end = useCallback(async () => {
    const sid = ref.current.sid;
    if (!sid || ref.current.ending) return;
    ref.current.ending = true; setPhase('ending');
    try { await rina('session/end', { method: 'POST', body: { sessionId: sid } }); } catch { /* server also ends it */ }
    for (let i = 0; i < 30; i++) {
      await new Promise(r => setTimeout(r, i ? 4000 : 1500));
      try {
        const st = await rina(`session/status?id=${sid}`);
        if (st.summary) { setOut(st); setPhase('summary'); ref.current = {}; refresh(); return; }
      } catch { /* keep polling */ }
    }
    setOut({ summary: { empty: true, didWell: [], improve: [], note: 'Your summary is taking longer than usual. It will appear on your dashboard shortly.' } });
    setPhase('summary'); ref.current = {}; refresh();
  }, [refresh]);

  async function start(mode) {
    setErr(''); setPhase('starting');
    try {
      const d = await rina('session/start', { method: 'POST', body: line ? { sentence: line.sentence, style: line.style, consent: true } : { lesson: lessonId, mode, consent: true } });
      ref.current = { sid: d.sessionId, endsAt: Date.now() + d.maxSeconds * 1000 };
      setSess(d); setLeft(d.maxSeconds); setOut(null); setPhase('live');
    } catch (e) { setErr(ERR[e.code] || 'Something went wrong. Please try again.'); setPhase('idle'); refresh(); }
  }

  useEffect(() => {   // "Practice with Rina" from the voice-demo box: starts once, only because the user pressed that button
    if (autoStart && line && me.consent && !blocked && !ref.current.auto) { ref.current.auto = true; start('line'); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {   // countdown: ends the session automatically when the allowance runs out
    if (phase !== 'live') return;
    const t = setInterval(() => {
      const l = Math.ceil((ref.current.endsAt - Date.now()) / 1000);
      setLeft(Math.max(0, l)); if (l <= 0) end();
    }, 1000);
    return () => clearInterval(t);
  }, [phase, end]);

  useEffect(() => {   // disconnect the avatar when the user leaves (close tab, go back, open another lesson)
    const bye = () => { const sid = ref.current.sid; if (sid && !ref.current.ending) rina('session/end', { method: 'POST', body: { sessionId: sid }, keepalive: true }).catch(() => {}); };
    window.addEventListener('pagehide', bye);
    return () => { window.removeEventListener('pagehide', bye); bye(); };
  }, []);

  const sum = out?.summary;
  const fin = sum?.final;

  if (phase === 'live') return (
    <div className={s.live}>
      <div className={s.liveBar}>
        <span className={s.dot} /> <b>Live with Rina</b>
        <span className={s.liveClock}>{mmss(left)} left</span>
        <button className={s.ghost} onClick={end}>End session</button>
      </div>
      <iframe className={s.liveFrame} src={sess.url} title="Live session with Rina" allow="camera; microphone; autoplay; fullscreen; display-capture" />
      <p className={s.small}>Allow your microphone when asked. Speak naturally and leave your pauses; Rina will wait.</p>
    </div>
  );
  if (phase === 'starting' || phase === 'ending') return (
    <Spinner text={phase === 'starting' ? 'Connecting you to Rina…' : 'Rina is writing your personal summary…'} />
  );
  if (phase === 'summary') return (
    <div className={s.summary}>
      {out.completedLesson === 9 && (
        <div className={s.completion}>
          <p className={s.kicker}>Programme complete</p>
          <h3 className={s.h2}>You completed The Art of Being Irresistible</h3>
          <ul className={s.transform}>{TRANSFORMATION.map(t => <li key={t} className={s.tOn}>{t}</li>)}</ul>
        </div>
      )}
      <h3 className={s.h3}>{fin ? 'Your final report' : 'Your session summary'}</h3>
      {out.completedLesson && <p className={s.badgeDone}>Lesson {out.completedLesson} completed</p>}
      {sum.empty ? <p className={s.lead}>{sum.note}</p> : (<>
        <div className={s.sumGrid}>
          <div><h4>{fin ? 'Your three strengths' : 'What you did well'}</h4><ul>{sum.didWell.map(x => <li key={x}>{x}</li>)}</ul></div>
          <div><h4>{fin ? 'Three recommendations' : 'What you can improve'}</h4><ul>{sum.improve.map(x => <li key={x}>{x}</li>)}</ul></div>
        </div>
        {fin && sum.comparison && <div className={s.challenge}><h4>Compared with your earlier sessions</h4><p>{sum.comparison}</p></div>}
        {sum.next && <div className={s.challenge}><h4>Your next challenge</h4><p>{sum.next}</p></div>}
      </>)}
      <h4 className={s.choiceHead}>What would you like to do next?</h4>
      <div className={s.choices}>
        {CHOICES.map(c => {
          const locked = (c.free && !info.freeTalk) || noLive(info) || (c.mode === 'continue' && !lessonId);
          return <button key={c.mode} className={s.choice} disabled={locked} onClick={() => start(c.mode)}>{c.label}</button>;
        })}
        <button className={`${s.choice} ${s.choiceMain}`} onClick={onNext}>{nextLabel || 'Finish and continue'}</button>
      </div>
      {noLive(info) && <p className={s.small}>You are out of live sessions for now. <a href="#upgrade" className={s.link}>See upgrade and extension options</a></p>}
      {err && <p className={s.err}>{err}</p>}
    </div>
  );

  return (
    <div className={s.startBox}>
      {quote && <p className={s.rinaQuote}>“{quote}”</p>}
      <div className={s.allow}>
        {info?.sessionsLeft != null
          ? <><span><b>{info.sessionsLeft}</b> of {info.sessionsMax} live sessions left</span><span>This session: up to <b>{info.sessionMaxSeconds} seconds</b></span></>
          : <><span><b>{mins(info?.remainingSeconds || 0)} min</b> of live coaching left</span>{info && <span>This session: up to <b>{mins(Math.min(info.remainingSeconds, info.sessionMaxSeconds))} min</b></span>}</>}
      </div>
      {!practised && <p className={s.nudge}>Tip: watch the film and say the exercises aloud first. You’ll get far more from your live minutes.</p>}
      <label className={s.consent}>
        <input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)} />
        <span>I agree that Rina may listen to our live conversation to give me feedback, and that a short summary of my progress is saved so she can remember me. I can delete this data at any time from my dashboard.</span>
      </label>
      {blocked ? (
        <p className={s.err}>
          {blocked === 'ended' && 'Your access has ended. '}{blocked === 'minutes' && 'You have no live coaching minutes left. '}{blocked === 'sessions' && 'You have used all 5 live sessions in your pass. '}
          <a className={s.link} href="#upgrade">See upgrade and extension options</a>
        </p>
      ) : (
        <button className={s.cta} disabled={!consent} onClick={() => start(line ? 'line' : lessonId ? 'lesson' : 'free')}>{cta || 'Start your session with Rina'}</button>
      )}
      {err && <p className={s.err}>{err}</p>}
    </div>
  );
}

/* ═══════════ VIEWS ═══════════ */
const STATUS = { completed: 'Completed', in_progress: 'In progress', none: 'Not started' };

const PLAN_LINE = p => p.key === 'intro'
  ? 'All nine lessons · 5 live sessions of up to 60 seconds · 20 voice demonstrations · 24-hour access'
  : `${p.lessons === 'all' ? 'All nine lessons' : 'Lesson 1'} · ${p.liveMinutes} min live coaching · ${p.accessHours >= 48 ? `${Math.round(p.accessHours / 24)}-day` : `${p.accessHours}-hour`} access`;

function Unlock({ me, first, refresh }) {
  const ent = me.ent;
  return (
    <section className={s.unlock}>
      <Img src="/images/rina-avatar.jpg" className={s.avatarLg} alt="Rina" />
      <h1 className={s.h1}>{ent ? 'Your access has ended' : `Welcome, ${first}`}</h1>
      <p className={s.lead}>{ent ? 'Choose how you’d like to continue.' : 'One simple pass. After payment your lessons open on this page straight away.'}</p>
      <div className={s.planRow} style={ent ? undefined : { gridTemplateColumns: 'minmax(0, 420px)', justifyContent: 'center' }}>
        {(ent ? me.plans : me.plans.filter(p => p.key === 'intro')).map(p => (
          <div key={p.key} className={`${s.planCard} ${p.key === 'full' ? s.planMain : ''}`}>
            <h3>{p.name}</h3>
            <p className={s.price}>${p.priceUsd}<small>{p.recurring ? ' / month' : ' one-time'}</small></p>
            <p className={s.small}>{PLAN_LINE(p)}</p>
            <a className={s.cta} href={p.stripeLink}>{p.key === 'intro' ? 'Start Practicing with Rina — $5' : `Get ${p.name}`}</a>
            {p.key === 'intro' && <p className={s.small}>24-hour access · 5 live practice sessions · No subscription<br />Start with one day. Continue whenever you like.</p>}
            {me.devGrant && <button className={s.ghost} onClick={async () => { await rina('dev-grant', { method: 'POST', body: { plan: p.key } }); refresh(); }}>Test: open without payment</button>}
          </div>
        ))}
      </div>
    </section>
  );
}

function Dashboard({ me, refresh, go, startLine }) {
  const [goal, setGoal] = useState(null);
  const [saved, setSaved] = useState(false);
  const ent = me.ent;
  const first = (me.user.name || '').split(' ')[0];
  if (!ent || !ent.active) return <Unlock me={me} first={first} refresh={refresh} />;
  const st = id => me.progress[id]?.status || 'none';
  const done = LESSONS.filter(l => st(l.id) === 'completed').length;
  const pct = Math.round((done / LESSONS.length) * 100);
  const allowed = ent.lessons;
  const current = LESSONS.find(l => st(l.id) === 'in_progress' && allowed.includes(l.id))
    || LESSONS.find(l => st(l.id) !== 'completed' && allowed.includes(l.id)) || LESSONS.filter(l => allowed.includes(l.id)).at(-1);
  const fullLink = me.plans.find(p => p.key === 'full')?.stripeLink;
  const fb = me.lastFeedback;
  const goalText = goal ?? me.goals ?? '';
  async function saveGoal(e) { e.preventDefault(); await rina('goals', { method: 'POST', body: { goals: goalText, consent: true } }); setSaved(true); refresh(); }
  async function wipe() { if (!window.confirm('Delete your coaching summaries, goal and consent? Your lesson progress stays.')) return; await rina('reset-data', { method: 'POST' }); setGoal(''); refresh(); }

  return (<>
    <section className={s.dashHero}>
      <Img src="/images/rina.jpg" className={s.heroImg} alt="Rina, your coach" />
      <div className={s.heroText}>
        <h1 className={s.h1}>Welcome back, {first}</h1>
        <p className={s.progressLine}>Your Transformation: <b>{done} of {LESSONS.length} Lessons Completed</b></p>
        <div className={s.bar} role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}><span style={{ width: `${pct}%` }} /></div>
        <p className={s.small}>{pct}% complete{done === 9 ? '. The programme is complete.' : ''}</p>
        <div className={s.heroActions}>
          {current && <button className={s.cta} onClick={() => go('lesson', current.id)}>{done ? 'Continue learning' : 'Start learning'}</button>}
          <button className={s.ghostLink} onClick={() => go('talk')}>Talk to Rina</button>
        </div>
        <p className={s.chips}>
          {ent.sessionsLeft != null
            ? <span><b>{ent.sessionsLeft} of {ent.sessionsMax}</b> live sessions left</span>
            : <span><b>{mins(ent.remainingSeconds)} min</b> live coaching left</span>}
          <span>{ent.planName}: access ends in <b>{timeLeft(ent.expiresAt - Date.now())}</b></span>
          {ent.plan === 'intro' && <a className={s.link} href="#upgrade">Upgrade or extend</a>}
        </p>
      </div>
    </section>

    {fb && (
      <section className={s.band}>
        <h2 className={s.h2}>Your last coaching feedback</h2>
        <div className={s.sumGrid}>
          <div><h4>What you did well</h4><ul>{fb.didWell.map(x => <li key={x}>{x}</li>)}</ul></div>
          <div><h4>Keep working on</h4><ul>{fb.improve.map(x => <li key={x}>{x}</li>)}</ul></div>
        </div>
        {fb.next && <p className={s.challengeLine}><b>Your next challenge:</b> {fb.next}</p>}
      </section>
    )}

    <section className={s.band} id="voice-demo">
      <RinaVoiceDemo mode="course" ent={ent} onChange={refresh} onPractice={startLine} />
    </section>

    <section className={s.band}>
      <h2 className={s.h2}>Your lessons</h2>
      <div className={s.grid}>
        {LESSONS.map(l => {
          const locked = !allowed.includes(l.id); const status = st(l.id);
          const isCur = current && current.id === l.id;
          return (
            <article key={l.id} className={`${s.card} ${isCur ? s.cardCur : ''} ${locked ? s.cardLocked : ''}`}>
              <div className={s.thumb}>
                <Img src={media(l.id).thumb} className={s.thumbImg} alt="" />
                <span className={s.thumbNo}>{l.id}</span>
                <span className={`${s.status} ${s[`st_${status}`]}`}>{locked ? 'Locked' : STATUS[status]}</span>
              </div>
              <div className={s.cardBody}>
                <h3 className={s.cardTitle}>{l.title}</h3>
                <p className={s.small}>About {l.minutes} minutes</p>
                {locked
                  ? <a className={s.ghostLink} href={fullLink}>Unlock</a>
                  : <button className={status === 'completed' ? s.ghostLink : s.cta} onClick={() => go('lesson', l.id)}>{status === 'completed' ? 'Review lesson' : status === 'in_progress' ? 'Resume lesson' : 'Start lesson'}</button>}
              </div>
            </article>
          );
        })}
      </div>
    </section>

    <section className={s.band} id="upgrade">
      <h2 className={s.h2}>Upgrade or extend your access</h2>
      <p className={s.lead}>Need more time with Rina? Pick what suits you. Everything you have done so far stays saved.</p>
      <div className={s.planRow} style={{ marginTop: 6 }}>
        {me.plans.map(p => (
          <div key={p.key} className={`${s.planCard} ${p.key === 'full' ? s.planMain : ''}`}>
            <h3>{p.key === 'intro' ? 'Another 24-hour pass' : p.name}</h3>
            <p className={s.price}>${p.priceUsd}<small>{p.recurring ? ' / month' : ' one-time'}</small></p>
            <p className={s.small}>{PLAN_LINE(p)}</p>
            <a className={p.key === 'full' ? s.cta : s.ghost} href={p.stripeLink}>{p.key === 'intro' ? 'Buy another pass' : `Get ${p.name}`}</a>
          </div>
        ))}
        <div className={s.planCard}>
          <h3>{me.topUp.name}</h3>
          <p className={s.price}>${me.topUp.priceUsd}<small> one-time</small></p>
          <p className={s.small}>{me.topUp.minutes} extra minutes of live coaching added to your allowance.</p>
          <a className={s.ghost} href={me.topUp.stripeLink}>Add minutes</a>
        </div>
      </div>
    </section>

    <section className={s.band}>
      <h2 className={s.h3}>What do you want from this programme?</h2>
      <form onSubmit={saveGoal} className={s.goalForm}>
        <input className={s.input} maxLength={300} value={goalText} onChange={e => { setGoal(e.target.value); setSaved(false); }} placeholder="For example: feel calm when I meet someone new" />
        <button className={s.ghost}>{saved ? 'Saved' : 'Save my goal'}</button>
      </form>
      <p className={s.small}>Rina uses your goal and summaries to remember you. <button className={s.linkBtn} onClick={wipe}>Delete my coaching data</button></p>
    </section>
  </>);
}

function Lesson({ id, me, refresh, go }) {
  const lesson = LESSONS.find(l => l.id === id);
  const [local, setLocal] = useState({ video: false, exercises: {} });
  const allowed = !!(me.ent?.active && me.ent.lessons.includes(id));
  useEffect(() => {
    if (!allowed) return;
    const p = me.progress[id];
    setLocal({ video: !!p?.video, exercises: p?.exercises || {} });
    if (!p) rina('progress', { method: 'POST', body: { lesson: id, patch: {} } }).then(refresh).catch(() => {});   // auto-saved: now "In progress"
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, allowed]);

  const fullLink = me.plans.find(p => p.key === 'full')?.stripeLink;
  if (!allowed) return (
    <section className={s.unlock}>
      <h1 className={s.h1}>Lesson {id} is locked</h1>
      <p className={s.lead}>{me.ent?.active ? 'This lesson is part of the complete programme.' : 'Your access has ended.'}</p>
      <a className={s.cta} href={fullLink}>Unlock the full programme</a> <button className={s.ghostLink} onClick={() => go('dash')}>Back to my lessons</button>
    </section>
  );

  const patch = body => rina('progress', { method: 'POST', body: { lesson: id, patch: body } }).catch(() => {});
  const st = n => me.progress[n]?.status;
  const doneCount = LESSONS.filter(l => st(l.id) === 'completed').length;
  const practised = lesson.exercises.every((_, i) => local.exercises[i]);
  const next = LESSONS.find(l => l.id === id + 1);
  const nextOk = next && me.ent.lessons.includes(next.id);
  const outOfLive = noLive(me.ent);
  const R = lesson.rina;

  return (<>
    <header className={s.lessonHead}>
      <Img src={media(id).thumb} className={s.lessonBg} alt="" />
      <div className={s.lessonHeadIn}>
        <p className={s.kicker}>Lesson {id} of 9 · about {lesson.minutes} minutes</p>
        <h1 className={s.h1}>{lesson.title}</h1>
        <p className={s.lead}>{lesson.tagline}</p>
        <nav className={s.jump} aria-label="Lesson sections">
          {[['secret', 'The secret'], ['film', 'The film'], ['why', 'Why it works'], ['turn', 'Your turn'], ['rina', 'Rina']].map(([a, b]) => (
            <a key={a} href={`#sec-${a}`} onClick={e => { e.preventDefault(); document.getElementById(`sec-${a}`)?.scrollIntoView({ behavior: 'smooth' }); }}>{b}</a>))}
        </nav>
      </div>
    </header>

    <section id="sec-secret" className={s.sec}>
      <h2 className={s.h2}>Discover the secret</h2>
      {lesson.secret.map((p, i) => <p key={i} className={s.prose}>{p}</p>)}
    </section>

    <section id="sec-film" className={s.sec}>
      <h2 className={s.h2}>Watch the man in action</h2>
      <p className={s.kicker}>{lesson.video.title}</p>
      <Film lesson={lesson} onPlay={() => { if (!local.video) { setLocal(l => ({ ...l, video: true })); patch({ video: true }); } }} />
    </section>

    <section id="sec-why" className={s.sec}>
      <h2 className={s.h2}>Discover why it works</h2>
      <dl className={s.why}>{lesson.why.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{fmt(v)}</dd></div>)}</dl>
      {lesson.whyNote && <p className={s.small}>{lesson.whyNote}</p>}
    </section>

    <section id="sec-turn" className={s.sec}>
      <h2 className={s.h2}>Your turn</h2>
      <p className={s.lead}>Say each line out loud before you meet Rina. Mark it once you’ve practised.</p>
      {lesson.exercises.map((ex, i) => (
        <div key={i} className={s.exercise}>
          <h3 className={s.h3}>Exercise {i + 1}. {ex.title}</h3>
          {ex.lines.map((t, j) => <Line key={j} t={t} />)}
          <label className={s.tick}>
            <input type="checkbox" checked={!!local.exercises[i]} onChange={e => { setLocal(l => ({ ...l, exercises: { ...l.exercises, [i]: e.target.checked } })); patch({ exercise: i, done: e.target.checked }); }} />
            I’ve practised this
          </label>
        </div>
      ))}
    </section>

    <section id="sec-rina" className={`${s.sec} ${s.rinaSec}`}>
      <div className={s.rinaHead}>
        <Img src="/images/rina.jpg" className={s.rinaImg} alt="Rina" />
        <div>
          <h2 className={s.h2}>{R.heading || 'Practise with Rina'}</h2>
          <p className={s.lead}>{R.blurb}</p>
          <p className={s.tag}>{R.tag}</p>
        </div>
      </div>
      <LiveSession key={id} lessonId={id} me={me} refresh={refresh} quote={R.quote} cta={R.cta} practised={practised}
        onNext={() => go(nextOk ? 'lesson' : 'dash', nextOk ? next.id : undefined)} nextLabel={nextOk ? `Finish and continue to Lesson ${next.id}` : 'Back to my lessons'} />
      <p className={s.small}>{R.after}</p>
      {st(id) !== 'completed' && outOfLive && (
        <button className={s.linkBtn} onClick={async () => { await patch({ manualComplete: true }); refresh(); }}>Mark this lesson as completed</button>
      )}
    </section>

    {lesson.final && (
      <section className={s.sec}>
        <h2 className={s.h2}>Your personal transformation</h2>
        <p className={s.progressLine}><b>{doneCount}/9</b> lessons completed{doneCount === 9 ? '. The programme is complete.' : ''}</p>
        <ul className={s.transform}>{TRANSFORMATION.map((t, i) => <li key={t} className={st(i + 1) === 'completed' ? s.tOn : ''}>{t}</li>)}</ul>
        <p className={s.prose}>{lesson.remember}</p>
      </section>
    )}
    {!lesson.final && <p className={s.remember}>{lesson.remember}</p>}
    <p className={s.nextRow}>
      <button className={s.ghostLink} onClick={() => go('dash')}>My lessons</button>
      {next && <span className={s.small}>Next: {next.title}</span>}
    </p>
  </>);
}

function Talk({ me, refresh, go }) {
  const fullLink = me.plans.find(p => p.key === 'full')?.stripeLink;
  const ok = me.ent?.active && me.ent.freeTalk;
  return (
    <section className={`${s.sec} ${s.rinaSec}`}>
      <div className={s.rinaHead}>
        <Img src="/images/rina.jpg" className={s.rinaImg} alt="Rina" />
        <div>
          <h1 className={s.h1}>Talk to Rina</h1>
          <p className={s.lead}>Practise a real dating situation, prepare for a date, talk about someone you like, or talk about anything at all.</p>
        </div>
      </div>
      {ok ? <LiveSession lessonId={null} me={me} refresh={refresh} cta="Start talking to Rina" onNext={() => go('dash')} nextLabel="Back to my lessons" />
        : <div className={s.invite}><p className={s.lead}>Open conversations are part of the complete programme.</p><a className={s.cta} href={fullLink}>Unlock the full programme</a> <button className={s.ghostLink} onClick={() => go('dash')}>Back to my lessons</button></div>}
    </section>
  );
}

function LinePractice({ line, me, refresh, go }) {
  return (
    <section className={`${s.sec} ${s.rinaSec}`}>
      <div className={s.rinaHead}>
        <Img src="/images/rina.jpg" className={s.rinaImg} alt="Rina" />
        <div>
          <h1 className={s.h1}>Practice with Rina</h1>
          <p className={s.lead}>Your line, delivered {line.style.toLowerCase()}:</p>
          <p className={s.prose}>“{line.sentence}”</p>
        </div>
      </div>
      <LiveSession key={line.at} lessonId={null} line={line} autoStart me={me} refresh={refresh} cta="Start my practice with Rina"
        onNext={() => go('dash')} nextLabel="Back to my lessons" />
    </section>
  );
}

/* ═══════════ PAGE ═══════════ */
const parseHash = h => { const m = /^#lesson-(\d)$/.exec(h || ''); return m ? { v: 'lesson', id: +m[1] } : h === '#talk' ? { v: 'talk' } : { v: 'dash' }; };
const scrollToHash = () => { const id = (window.location.hash || '').slice(1); if (id === 'upgrade' || id === 'voice-demo') setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }), 80); };

export default function RinaCourse() {
  const router = useRouter();
  const [me, setMe] = useState(null);
  const [error, setError] = useState('');
  const [view, setView] = useState({ v: 'dash' });

  const refresh = useCallback(async () => {
    try { setMe(await rina('me')); setError(''); }
    catch (e) {
      if (e.status === 401) { router.push('/login?next=%2Frina-course'); return; }
      setError(`We could not load your programme: ${describe(e)}. Please refresh the page.`);
    }
  }, [router]);

  useEffect(() => {
    if (!localStorage.getItem('token')) { router.push('/login?next=%2Frina-course'); return; }
    refresh(); setView(parseHash(window.location.hash)); scrollToHash();
    const pop = () => { setView(parseHash(window.location.hash)); window.scrollTo(0, 0); scrollToHash(); };
    window.addEventListener('hashchange', pop);
    return () => window.removeEventListener('hashchange', pop);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const go = (v, id) => { window.location.hash = v === 'lesson' ? `lesson-${id}` : v === 'talk' ? 'talk' : ''; if (v === 'dash') history.replaceState(null, '', window.location.pathname); setView(v === 'lesson' ? { v, id } : { v }); window.scrollTo(0, 0); };
  const startLine = (sentence, style) => { setView({ v: 'line', line: { sentence, style, at: Date.now() } }); window.scrollTo(0, 0); };
  const active = me?.ent?.active;

  return (
    <div className={s.page}>
      <Head>
        <title>Rina AI · The Art of Being Irresistible</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="robots" content="noindex" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500;1,600&family=Inter:wght@400;500;600&display=swap" rel="stylesheet" />
      </Head>
      <nav className={s.nav}>
        <a href="/" className={s.logo}>Voice<span>Control</span> AI</a>
        <div className={s.navRight}>
          <button className={s.navLink} onClick={() => go('dash')}>My lessons</button>
          {active && me.ent.freeTalk && <button className={s.navBtn} onClick={() => go('talk')}>Talk to Rina</button>}
        </div>
      </nav>
      <main>
        {error ? <p className={s.err} style={{ padding: 40 }}>{error}</p>
          : !me ? <Spinner />
          : view.v === 'lesson' && LESSONS.some(l => l.id === view.id) ? <Lesson key={view.id} id={view.id} me={me} refresh={refresh} go={go} />
          : view.v === 'talk' ? <Talk me={me} refresh={refresh} go={go} />
          : view.v === 'line' ? <LinePractice line={view.line} me={me} refresh={refresh} go={go} />
          : <Dashboard me={me} refresh={refresh} go={go} startLine={startLine} />}
      </main>
      <footer className={s.footer}>© {new Date().getFullYear()} Voice Control AI</footer>
    </div>
  );
}