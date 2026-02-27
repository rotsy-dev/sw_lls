import { Hono } from "npm:hono";
import { cors } from "npm:hono/cors";
import { logger } from "npm:hono/logger";
import { createClient } from "npm:@supabase/supabase-js";
import * as kv from "./kv_store.tsx";

const app = new Hono();

// Supabase client
const supabase = createClient(
  Deno.env.get('SUPABASE_URL') ?? '',
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
);

// Enable logger
app.use('*', logger(console.log));

// Enable CORS for all routes and methods
app.use(
  "/*",
  cors({
    origin: "*",
    allowHeaders: ["Content-Type", "Authorization"],
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    exposeHeaders: ["Content-Length"],
    maxAge: 600,
  }),
);

// Health check endpoint
app.get("/make-server-44548e71/health", (c) => {
  return c.json({ status: "ok" });
});

// Auth endpoints
app.post("/make-server-44548e71/auth/signup", async (c) => {
  try {
    const { email, password, name } = await c.req.json();

    if (!email || !password || !name) {
      return c.json({ error: 'Missing required fields' }, 400);
    }

    // Create user with Supabase Auth
    const { data, error } = await supabase.auth.admin.createUser({
      email,
      password,
      user_metadata: { 
        name,
        role: 'member', // Default role
      },
      // Automatically confirm email since email server is not configured
      email_confirm: true,
    });

    if (error) {
      console.log('Signup error:', error);
      return c.json({ error: error.message }, 400);
    }

    // Store additional user data in KV
    await kv.set(`user:${data.user.id}`, {
      id: data.user.id,
      email,
      name,
      role: 'member',
      joinDate: new Date().toISOString(),
      eventsAttended: 0,
    });

    return c.json({ success: true, user: data.user });
  } catch (error) {
    console.log('Signup error:', error);
    return c.json({ error: 'Internal server error during signup' }, 500);
  }
});

// Get user profile
app.get("/make-server-44548e71/user/profile", async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    if (!accessToken) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const { data: { user }, error } = await supabase.auth.getUser(accessToken);
    if (error || !user) {
      return c.json({ error: 'Unauthorized: Invalid token' }, 401);
    }

    // Get additional user data from KV
    const userData = await kv.get(`user:${user.id}`);
    
    return c.json({ 
      user: {
        id: user.id,
        email: user.email,
        name: user.user_metadata?.name,
        role: user.user_metadata?.role || 'member',
        ...userData,
      }
    });
  } catch (error) {
    console.log('Profile error:', error);
    return c.json({ error: 'Internal server error while fetching profile' }, 500);
  }
});

// Chat endpoints
app.get("/make-server-44548e71/chat/messages", async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    if (!accessToken) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const { data: { user }, error } = await supabase.auth.getUser(accessToken);
    if (error || !user) {
      return c.json({ error: 'Unauthorized: Invalid token' }, 401);
    }

    // Get messages from KV (last 100 messages)
    const messages = await kv.getByPrefix('chat:message:') || [];
    
    // Sort by timestamp descending and limit
    const sortedMessages = messages
      .sort((a: any, b: any) => b.timestamp - a.timestamp)
      .slice(0, 100)
      .reverse();
    
    return c.json({ messages: sortedMessages });
  } catch (error) {
    console.log('Get messages error:', error);
    return c.json({ error: 'Internal server error while fetching messages' }, 500);
  }
});

app.post("/make-server-44548e71/chat/send", async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    if (!accessToken) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const { data: { user }, error } = await supabase.auth.getUser(accessToken);
    if (error || !user) {
      return c.json({ error: 'Unauthorized: Invalid token' }, 401);
    }

    const { content, image } = await c.req.json();
    
    if (!content && !image) {
      return c.json({ error: 'Message content or image required' }, 400);
    }

    const messageId = crypto.randomUUID();
    const timestamp = Date.now();
    
    const message = {
      id: messageId,
      userId: user.id,
      userName: user.user_metadata?.name || 'Membre',
      content: content || '',
      image: image || null,
      timestamp,
      reactions: {},
    };

    await kv.set(`chat:message:${timestamp}:${messageId}`, message);
    
    return c.json({ success: true, message });
  } catch (error) {
    console.log('Send message error:', error);
    return c.json({ error: 'Internal server error while sending message' }, 500);
  }
});

app.post("/make-server-44548e71/chat/react", async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    if (!accessToken) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const { data: { user }, error } = await supabase.auth.getUser(accessToken);
    if (error || !user) {
      return c.json({ error: 'Unauthorized: Invalid token' }, 401);
    }

    const { messageId, emoji } = await c.req.json();
    
    // Find and update message
    const messages = await kv.getByPrefix('chat:message:') || [];
    const message = messages.find((m: any) => m.id === messageId);
    
    if (!message) {
      return c.json({ error: 'Message not found' }, 404);
    }

    // Toggle reaction
    if (!message.reactions) message.reactions = {};
    if (!message.reactions[emoji]) message.reactions[emoji] = [];
    
    const userIndex = message.reactions[emoji].indexOf(user.id);
    if (userIndex > -1) {
      message.reactions[emoji].splice(userIndex, 1);
      if (message.reactions[emoji].length === 0) {
        delete message.reactions[emoji];
      }
    } else {
      message.reactions[emoji].push(user.id);
    }

    // Find the key to update
    const allMessages = await kv.getByPrefix('chat:message:') || [];
    const messageKey = Object.keys(allMessages).find((key: string) => {
      const msg = allMessages[key as any];
      return msg?.id === messageId;
    });

    if (messageKey) {
      await kv.set(messageKey, message);
    }
    
    return c.json({ success: true, message });
  } catch (error) {
    console.log('React to message error:', error);
    return c.json({ error: 'Internal server error while reacting to message' }, 500);
  }
});

// Admin endpoints
app.get("/make-server-44548e71/admin/stats", async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    if (!accessToken) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const { data: { user }, error } = await supabase.auth.getUser(accessToken);
    if (error || !user || user.user_metadata?.role !== 'admin') {
      return c.json({ error: 'Unauthorized: Admin access required' }, 403);
    }

    const users = await kv.getByPrefix('user:') || [];
    const events = await kv.getByPrefix('event:') || [];
    const messages = await kv.getByPrefix('chat:message:') || [];

    return c.json({
      stats: {
        totalMembers: users.length,
        totalEvents: events.length,
        totalMessages: messages.length,
        activeMembers: users.filter((u: any) => u.eventsAttended > 0).length,
      }
    });
  } catch (error) {
    console.log('Admin stats error:', error);
    return c.json({ error: 'Internal server error while fetching stats' }, 500);
  }
});

Deno.serve(app.fetch);