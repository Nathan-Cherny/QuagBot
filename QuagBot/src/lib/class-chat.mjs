import { AIError, createAIConversation, deleteAIConversation, listAIConversations } from './ai-backend.mjs';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function validateClassId(classId) {
  if (typeof classId !== 'string' || !UUID.test(classId)) {
    throw new AIError('Select a valid classroom.', 400);
  }
}

export async function createScopedConversation(supabase, { userId, classId, title, signal },
  { create = createAIConversation, remove = deleteAIConversation } = {}) {
  if (classId == null) return create({ userId, title, signal });
  validateClassId(classId);
  const { data: member, error } = await supabase.from('classroom_members').select('class_id')
    .eq('class_id', classId).eq('user_id', userId).maybeSingle();
  if (error) throw new AIError('Could not check classroom membership.', 503);
  if (!member) throw new AIError('Join this classroom before starting a class chat.', 403);

  const conversation = await create({ userId, title, signal });
  const { error: saveError } = await supabase.from('classroom_conversations').insert({
    class_id: classId, student_id: userId, conversation_id: conversation.id,
  });
  if (saveError) {
    // An orphaned AI conversation stays private if saving its class fails.
    await remove({ userId, conversationId: conversation.id }).catch(() => {});
    throw new AIError('Could not save the classroom for this chat. Please try again.', 503);
  }
  return conversation;
}

// RLS restricts these links to the student or the owner of the selected classroom.
export async function getClassConversationIds(supabase, { classId, studentId }) {
  validateClassId(classId);
  const { data, error } = await supabase.from('classroom_conversations').select('conversation_id')
    .eq('class_id', classId).eq('student_id', studentId);
  console.log(JSON.stringify(error))
  if (error) throw new AIError(`Could not load class chats. ${JSON.stringify(error)}`, 503);
  return new Set(data.map(({ conversation_id }) => conversation_id));
}

export async function listClassConversations(supabase, { classId, studentId, signal },
  list = listAIConversations) {
    console.log("test1")
  const ids = await getClassConversationIds(supabase, { classId, studentId });
  if (!ids.size) return [];
  const conversations = await list({ userId: studentId, signal });
  return conversations.filter(({ id }) => ids.has(id));
}

export async function addConversationClasses(supabase, userId, conversations) {
  if (!conversations.length) return conversations;
  const { data, error } = await supabase.from('classroom_conversations').select('conversation_id,class_id')
    .eq('student_id', userId);
  if (error) throw new AIError('Could not load chat visibility.', 503);
  const classes = new Map(data.map(({ conversation_id, class_id }) => [conversation_id, class_id]));
  return conversations.map((chat) => ({ ...chat, classId: classes.get(chat.id) ?? null }));
}
