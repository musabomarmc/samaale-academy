import { videoLinkOf } from "../utils/videoLink.js";

// A lesson as the lesson editor holds it: title, video and materials. Older lessons may still carry a quiz or an
// assignment from before they became separate activities (online/assess/); those are sent back unchanged.
export const lessonForm = (lesson) => ({
    title: lesson?.title || "",
    description: lesson?.description || "",
    // a video link (YouTube, Vimeo, Google Drive, MP4); with an upload too, the upload plays first
    videoLink: lesson?.videoUrl || videoLinkOf(lesson?.video),
    videoFile: lesson?.videoFile?.filename ? lesson.videoFile : null,
    durationMinutes: lesson?.durationMinutes ?? "",
    resources: lesson?.resources?.length ? lesson.resources : [],
    quiz: lesson?.quiz?.length ? lesson.quiz : [],
    assignment: { instructions: lesson?.assignment?.instructions || "", dueDate: lesson?.assignment?.dueDate ? lesson.assignment.dueDate.slice(0, 10) : "" },
    visible: lesson ? lesson.visible : true
});

// What is sent to the server (POST /lessons or PUT /lessons/:id)
export const lessonPayload = (form) => ({
    ...form,
    videoLink: form.videoLink.trim(),
    durationMinutes: form.durationMinutes === "" || form.durationMinutes == null ? null : Number(form.durationMinutes),
    assignment: { ...form.assignment, dueDate: form.assignment.dueDate || null }
});

