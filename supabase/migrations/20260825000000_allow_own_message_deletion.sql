-- Phase 3B-7: allow a participant to delete their own messages.
--
-- The original messages table (see
-- 20260821220000_create_conversations_and_messages.sql) intentionally
-- shipped with no DELETE grant and no DELETE policy at all — deleting your
-- own message wasn't a requirement at the time (see that migration's own
-- "No DELETE policy: normal users cannot delete messages." comment). This
-- migration adds exactly that capability, and nothing else: no existing
-- grant or policy on public.conversations or public.messages is touched,
-- modified, or dropped. Same shape as every other "delete your own row"
-- policy already in this project (see "Owners can delete their own
-- listings" / "Users can remove their own saved listings").

grant delete on public.messages to authenticated;

create policy "Senders can delete their own messages"
  on public.messages
  for delete
  to authenticated
  using (sender_id = auth.uid());
