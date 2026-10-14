import mongoose from "mongoose";

// The discussion forum of an Online course. A topic has a title and no `thread`; a reply points to its topic.
// Students in the course (fee paid), its teachers and admins can read and write.
const forumPostSchema = new mongoose.Schema(
    {
        course: { type: mongoose.Schema.Types.ObjectId, ref: "online_courses", required: true, index: true },
        thread: { type: mongoose.Schema.Types.ObjectId, ref: "online_forum_posts", default: null, index: true }, // null = a topic
        author: { type: mongoose.Schema.Types.ObjectId, ref: "users", required: true },
        title: { type: String, trim: true },                 // topics only
        body: { type: String, required: true, trim: true },
        // Topics
        pinned: { type: Boolean, default: false },
        locked: { type: Boolean, default: false },
        answer: { type: mongoose.Schema.Types.ObjectId, ref: "online_forum_posts", default: null }, // the reply marked as the answer
        replyCount: { type: Number, default: 0 },
        lastActivityAt: { type: Date, default: Date.now },
        editedAt: Date,
        deletedAt: Date                                       // removed posts keep their place in a conversation
    },
    { timestamps: true }
);

forumPostSchema.index({ course: 1, thread: 1, pinned: -1, lastActivityAt: -1 });

const forumPostTable = mongoose.model("online_forum_posts", forumPostSchema);
export default forumPostTable;
