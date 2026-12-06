import React, { useEffect, useCallback, useRef } from "react";
import { useForm } from "react-hook-form";
import { useAppDispatch } from "@/hooks/useAppStore";
import { zodResolver } from "@hookform/resolvers/zod";
import { Send, Loader2, Trash2, MessageCircle } from "lucide-react";
import toast from "react-hot-toast";
import {
  useGetProjectCommentsQuery,
  useCreateCommentMutation,
  useDeleteCommentMutation,
  commentsApi,
} from "../../features/comments/commentsApi";
import useSocketEvents from "../../hooks/useSocketEvents";
import {
  createCommentSchema,
  type CreateCommentInput,
} from "../../utils/schemas/commentSchema";
import { useAuth } from "../../hooks/useAuth";

export interface ProjectCommentSectionProps {
  projectId: string;
  disableAutoScroll?: boolean;
}

const ProjectCommentSection: React.FC<ProjectCommentSectionProps> = ({
  projectId,
  disableAutoScroll = false,
}) => {
  const { data, isLoading, isError } = useGetProjectCommentsQuery(projectId, {
    skip: !projectId,
  });
  const [createComment, { isLoading: isCreating }] = useCreateCommentMutation();
  const [deleteComment] = useDeleteCommentMutation();
  const comments = (data as any)?.data?.comments || [];

  const { user } = useAuth();
  const currentUserId = user?._id || (user as { id?: string } | null)?.id;

  const { on, emit, isConnected } = useSocketEvents();
  const dispatch = useAppDispatch();

  const { register, handleSubmit, reset } = useForm<CreateCommentInput>({
    resolver: zodResolver(createCommentSchema),
  });

  const chatEndRef = useRef<HTMLDivElement>(null);
  const messagesRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (disableAutoScroll) return;
    if (messagesRef.current) {
      messagesRef.current.scrollTo({
        top: messagesRef.current.scrollHeight,
        behavior: "smooth",
      });
    }
  }, [comments, disableAutoScroll]);

  const handleNewComment = useCallback(
    (newComment: any) => {
      if (newComment.project !== projectId?.toString()) return;
      if (newComment.user?._id === currentUserId?.toString()) return;

      dispatch(
        commentsApi.util.updateQueryData(
          "getProjectComments" as any,
          projectId as any,
          (draft: any) => {
            if (
              draft?.data?.comments &&
              !draft.data.comments.some((c: any) => c._id === newComment._id)
            ) {
              draft.data.comments.push(newComment);
            }
          },
        ),
      );
    },
    [dispatch, projectId, currentUserId],
  );

  const handleDeleteComment = useCallback(
    (deletedComment: any) => {
      if (deletedComment.projectId !== projectId.toString()) return;
      dispatch(
        commentsApi.util.updateQueryData(
          "getProjectComments" as any,
          projectId as any,
          (draft: any) => {
            if (draft?.data?.comments) {
              const idx = draft.data.comments.findIndex(
                (c: any) => c._id === deletedComment.commentId,
              );
              if (idx !== -1) draft.data.comments.splice(idx, 1);
            }
          },
        ),
      );
    },
    [dispatch, projectId],
  );

  useEffect(() => {
    if (!projectId || !isConnected || !on || !emit) return;

    emit("joinProjects", [projectId]);
    const unsubCreated = on("comment:created", handleNewComment);
    const unsubDeleted = on("comment:deleted", handleDeleteComment);

    return () => {
      unsubCreated();
      unsubDeleted();
      emit("leaveProject", projectId);
    };
  }, [projectId, on, emit, isConnected, handleNewComment, handleDeleteComment]);

  const onSubmit = async (values: CreateCommentInput) => {
    try {
      await createComment({ projectId, ...values }).unwrap();
      reset();
    } catch {
      toast.error("Failed to send message.");
    }
  };

  const onDelete = async (commentId: string) => {
    try {
      await deleteComment({ projectId, commentId }).unwrap();
      toast.success("Message removed");
    } catch {
      toast.error("Failed to delete message.");
    }
  };

  const sortedComments = [...comments].sort(
    (a: any, b: any) =>
      new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
  );

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* HEADER */}
      <div className="mb-3 flex shrink-0 items-center justify-between">
        <h3 className="flex items-center gap-2 text-base font-bold text-gray-800 dark:text-white/90">
          <MessageCircle className="size-4.5 text-brand-500" />
          Discussions
          <span className="rounded-full bg-brand-50 px-2 py-0.5 text-theme-xs font-semibold text-brand-500 dark:bg-brand-500/10">
            {comments.length}
          </span>
        </h3>
        {isLoading && (
          <div className="flex items-center gap-1.5 text-theme-xs text-gray-400">
            <Loader2 className="size-3.5 animate-spin text-brand-500" />
            Loading...
          </div>
        )}
      </div>

      {/* MESSAGES LIST */}
      <div
        ref={messagesRef}
        className="flex min-h-0 flex-1 flex-col overflow-y-auto pr-1"
      >
        <div className="flex flex-col gap-3 py-1">
          {isError ? (
            <p className="py-8 text-center text-theme-xs text-error-500">
              Failed to load messages.
            </p>
          ) : comments.length === 0 ? (
            <div className="py-12 text-center text-gray-400">
              <MessageCircle className="mx-auto mb-2 size-8 text-gray-300 dark:text-gray-600" />
              <p className="text-theme-xs">No messages yet. Start the conversation!</p>
            </div>
          ) : (
            (() => {
              let lastDate: string | null = null;
              return sortedComments.map((msg: any) => {
                const msgDate = new Date(msg.createdAt);
                const dateKey = msgDate.toDateString();
                const dateLabel = msgDate.toLocaleDateString([], {
                  month: "short",
                  day: "numeric",
                });
                const showDate = dateKey !== lastDate;
                lastDate = dateKey;
                const mine = msg.user?._id === currentUserId;

                return (
                  <React.Fragment key={msg._id}>
                    {showDate && (
                      <div className="my-2 flex justify-center">
                        <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-[10px] font-medium text-gray-500 dark:bg-gray-800 dark:text-gray-400">
                          {dateLabel}
                        </span>
                      </div>
                    )}
                    <div
                      className={`flex ${
                        mine ? "justify-end" : "justify-start"
                      }`}
                    >
                      <div
                        className={`max-w-[85%] rounded-2xl p-3 text-xs sm:max-w-xs sm:text-sm ${
                          mine
                            ? "rounded-br-none bg-brand-500 text-white shadow-theme-xs"
                            : "rounded-bl-none border border-gray-200 bg-gray-50 text-gray-800 dark:border-gray-800 dark:bg-gray-800 dark:text-white/90"
                        }`}
                      >
                        <div className="mb-1 flex items-center justify-between gap-3 text-[11px] opacity-80">
                          <span className="truncate font-semibold">
                            {msg.user?.name || "Member"}
                          </span>
                          <span className="shrink-0 text-[10px] opacity-70">
                            {msgDate.toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </div>
                        <p className="break-words leading-relaxed">{msg.content}</p>
                        {mine && (
                          <div className="mt-1.5 flex justify-end">
                            <button
                              type="button"
                              onClick={() => onDelete(msg._id)}
                              aria-label="Delete message"
                              className="text-white/70 transition hover:text-white"
                            >
                              <Trash2 className="size-3" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </React.Fragment>
                );
              });
            })()
          )}
        </div>
        <div ref={chatEndRef} />
      </div>

      {/* INPUT */}
      <form
        onSubmit={handleSubmit(onSubmit)}
        className="mt-3 flex shrink-0 items-center gap-2 border-t border-gray-100 pt-3 dark:border-gray-800"
      >
        <input
          {...register("content")}
          placeholder="Type a message..."
          disabled={isCreating}
          className="flex-1 rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2 text-xs text-gray-800 outline-none placeholder:text-gray-400 focus:border-brand-500 focus:bg-white dark:border-gray-700 dark:bg-gray-800 dark:text-white/90 dark:placeholder:text-gray-500 sm:text-sm"
        />
        <button
          type="submit"
          disabled={isCreating}
          aria-label="Send message"
          className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand-500 text-white shadow-theme-xs transition hover:bg-brand-600 disabled:opacity-50"
        >
          {isCreating ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Send className="size-4" />
          )}
        </button>
      </form>
    </div>
  );
};

export default ProjectCommentSection;
