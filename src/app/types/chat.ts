export interface PrivateConversation {
    id: string;
    user1_id: string;
    user2_id: string;
    last_message: string | null;
    last_message_at: string;
    created_at: string;
    user1?: Profile;
    user2?: Profile;
}

export interface PrivateMessage {
    id: string;
    conversation_id: string;
    user_id: string;
    content: string | null;
    image_url: string | null;
    read_at: string | null;
    created_at: string;
    user?: Profile;
}

export interface Profile {
    id: string;
    name: string;
    email: string;
    avatar_url: string | null;
    avatar_initials: string | null;
    avatar_color: string | null;
    role: string;
}

export interface Notification {
    id: string;
    user_id: string;
    type: 'private_message' | 'group_message' | 'reaction' | 'mention';
    title: string;
    content: string;
    data: any;
    read_at: string | null;
    created_at: string;
}