import React, { useState, useEffect, useCallback, useRef } from "react";
import { useForm } from "react-hook-form";
import { useDispatch } from "react-redux";
import { zodResolver } from "@hookform/resolvers/zod";
import {
    Send,
    Loader2,
    Trash2,
    User,
    X,
    Save,
    MessageCircle
} from "lucide-react";
import toast from "react-hot-toast";
import {
    useGetProjectCommentsQuery,
    useCreateCommentMutation,
    useDeleteCommentMutation,
    commentsApi,
} from "../../features/comments/commentsApi";
import useSocketEvents from "../../hooks/useSocketEvents";
import { createCommentSchema } from "../../utils/schemas/commentSchema";
import { Button, Textarea } from "../ui/reusableComponents/index";
import { useAuth } from "../../hooks/useAuth";

const ProjectCommentSection = ({ projectId, disableAutoScroll = false }) => {
    const { data, isLoading, isError } = useGetProjectCommentsQuery(projectId, {
        skip: !projectId, // Skip if no projectId
    });
    const [createComment, { isLoading: isCreating }] = useCreateCommentMutation();
    const [deleteComment] = useDeleteCommentMutation();
    const comments = data?.data?.comments || [];

    const { user } = useAuth();



    const currentUserId = user?._id;

    const { on, emit, isConnected } = useSocketEvents();
    const dispatch = useDispatch();

    const { register, handleSubmit, reset, setValue, watch } = useForm({
        resolver: zodResolver(createCommentSchema),
    });

    const chatEndRef = useRef();

    // Scroll to bottom on new message
    useEffect(() => {
        if (disableAutoScroll) return;
        if (chatEndRef.current) {
            chatEndRef.current.scrollIntoView({ behavior: "smooth" });
        }
    }, [comments]);

    /* -----------------------
        SOCKET HANDLERS
    ------------------------*/
    const handleNewComment = useCallback(
        (newComment) => {
            console.log('🔔 RECEIVED COMMENT EVENT:', newComment);
            if (newComment.project !== projectId?.toString()) return;
            if (newComment.user._id === currentUserId?.toString()) return;

            dispatch(
                commentsApi.util.updateQueryData(
                    "getProjectComments",
                    projectId,
                    (draft) => {
                        draft.data.comments.push(newComment);
                    }
                )
            );
        },
        [dispatch, projectId, currentUserId]
    );

    const handleDeleteComment = useCallback(
        (deletedComment) => {
            if (deletedComment.projectId !== projectId.toString()) return;
            dispatch(
                commentsApi.util.updateQueryData(
                    "getProjectComments",
                    projectId,
                    (draft) => {
                        const idx = draft.data.comments.findIndex(
                            (c) => c._id === deletedComment.commentId
                        );
                        if (idx !== -1) draft.data.comments.splice(idx, 1);
                    }
                )
            );
        },
        [dispatch, projectId]
    );

    useEffect(() => {
        if (!projectId || !on || !emit) return;

        const joinAndListen = () => {
            console.log(`🔌 Joining room for project: ${projectId}`);
            emit("joinProjects", [projectId]);
            on("comment:created", handleNewComment);
            on("comment:deleted", handleDeleteComment);
        };

        if (isConnected) {
            joinAndListen();
        }

        const cleanupConnect = on("connect", () => {
            console.log('🔄 Socket connected/reconnected - ProjectCommentSection joining');
            joinAndListen();
        });

        return () => {
            console.log(`Socket: Leaving Project ID: ${projectId}`);
            cleanupConnect();
            emit("leaveProject", projectId);
        };
    }, [projectId, on, emit, isConnected, handleNewComment, handleDeleteComment]);

    /* -----------------------
        COMMENT CRUD
    ------------------------*/
    const onSubmit = async (data) => {
        if (!data.content.trim()) return;
        try {
            await createComment({ projectId, content: data.content }).unwrap();
            reset();
        } catch (err) {
            toast.error(err?.data?.message || "Failed to send comment.");
        }
    };

    const onDelete = async (id) => {
        if (!window.confirm("Delete this message?")) return;
        try {
            await deleteComment({ projectId, commentId: id }).unwrap();
        } catch (err) {
            toast.error(err?.data?.message || "Failed to delete.");
        }
    };


    /* -----------------------
        RENDER
    ------------------------*/
    const sortedComments = [...comments].sort(
        (a, b) => new Date(a.createdAt) - new Date(b.createdAt)
    );

    const messagesRef = useRef(null);
    const [shouldAlignBottom, setShouldAlignBottom] = useState(false);

    useEffect(() => {
        if (!messagesRef.current) return;
        const el = messagesRef.current;

        const isOverflowing = el.scrollHeight > el.clientHeight + 5;


        setShouldAlignBottom(!isOverflowing);


        requestAnimationFrame(() => {
            el.scrollTop = el.scrollHeight;
        });
    }, [sortedComments]);

    return (
        <div className="flex flex-col h-full min-h-0">
            {/* Header */}
            <div className="mb-4 flex-shrink-0">
                <h2 className="text-3xl font-semibold dark:text-white flex items-center gap-2">
                    <MessageCircle className="w-5 h-5 dark:text-white" />
                    Messages ({comments.length})
                </h2>
                {isLoading && (
                    <div className="flex items-center gap-2 text-gray-400 mt-2">
                        <Loader2 className="w-4 h-4 animate-spin" /> Loading...
                    </div>
                )}
            </div>

            {/* MESSAGES CONTAINER */}
            <div
                ref={messagesRef}
                className="flex-1 overflow-y-auto pr-2 min-h-0 flex flex-col message-scroll"
            >
                <div className={`flex flex-col ${shouldAlignBottom ? "mt-auto" : ""} gap-4`}>
                    {isError ? (
                        <p className="text-center text-red-400">Failed to load messages.</p>
                    ) : comments.length === 0 ? (
                        <p className="text-gray-500 text-center mt-20">
                            No messages yet — start the conversation!
                        </p>
                    ) : (
                        (() => {
                            let lastDate = null;
                            return sortedComments.map((msg) => {
                                const msgDate = new Date(msg.createdAt);
                                const dateKey = msgDate.toDateString();
                                const dateLabel = msgDate.toLocaleDateString([], {
                                    weekday: "long",
                                    year: "numeric",
                                    month: "short",
                                    day: "numeric",
                                });
                                const showDate = dateKey !== lastDate;
                                lastDate = dateKey;
                                const mine = msg.user._id === currentUserId;
                                console.log(msg);
                                console.log(currentUserId);
                                console.log(mine);

                                return (
                                    <React.Fragment key={msg._id}>
                                        {showDate && (
                                            <div className="flex justify-center my-3">
                                                <span className="bg-gray-200 dark:bg-gray-700 text-xs px-3 py-1 rounded-full text-gray-600 dark:text-gray-300">
                                                    {dateLabel}
                                                </span>
                                            </div>
                                        )}
                                        <div className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                                            <div
                                                className={`max-w-xs md:max-w-md p-3 rounded-2xl shadow-sm border ${mine
                                                    ? "bg-blue-600 text-white border-blue-500 rounded-br-none"
                                                    : "bg-white dark:bg-[#18181b] text-gray-900 dark:text-gray-100 border-gray-300 dark:border-gray-700 rounded-bl-none"
                                                    }`}
                                            >
                                                <div className="flex items-center justify-between mb-1">
                                                    <span className="text-xs font-medium opacity-80">
                                                        {msg.user?.name || "Anonymous"}
                                                    </span>
                                                    <span className="text-[10px] opacity-60 ml-2">
                                                        {msgDate.toLocaleTimeString([], {
                                                            hour: "2-digit",
                                                            minute: "2-digit",
                                                        })}
                                                    </span>
                                                </div>
                                                <p className="text-sm break-words">{msg.content}</p>
                                                {mine && (
                                                    <div className="flex justify-end mt-2">
                                                        <button
                                                            onClick={() => onDelete(msg._id)}
                                                            className="text-white/70 hover:text-white"
                                                        >
                                                            <Trash2 className="w-3.5 h-3.5" />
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
                className="flex gap-2 mt-4 flex-shrink-0"
            >
                <input
                    {...register("content")}
                    placeholder="Type a message..."
                    className="flex-1 bg-gray-100 dark:bg-[#10121b] border border-gray-300 dark:border-gray-700 rounded-xl px-4 py-2.5 text-sm text-gray-900 dark:text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    disabled={isCreating}
                />
                <button
                    type="submit"
                    disabled={isCreating}
                    className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white p-2.5 rounded-xl transition"
                >
                    {isCreating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                </button>
            </form>
        </div>
    );
};

export default ProjectCommentSection;
