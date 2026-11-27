import { confirmDialog } from "./ConfirmDialog.jsx";
import { tr } from "../i18n/online.js";

// Deletes an online or self-paced course. The server refuses a course that has learners (code HAS_LEARNERS) until the
// admin confirms twice more: what happens to the learners, then the course name typed in. Resolves to the server's answer.
//   deleteCourse(OnlineRequest, `/manage/courses/${id}`, "online")
export const deleteCourse = async (send, url, kind) => {
    const first = await send(url, { method: "DELETE" });
    if (first.code !== "HAS_LEARNERS") return first;
    const { learners = 0, paid = 0, title = "" } = first.data || {};
    const notDeleted = { success: false, message: tr("The course was not deleted") };

    const online = kind === "online";
    const goOn = await confirmDialog({
        title: tr("\"{{title}}\" has {{n}} learner(s)", { title, n: learners }),
        message: tr("Are you sure? If you delete it anyway:"),
        points: [
            online ? tr("Its learners lose their place and their classroom.") : tr("Its learners lose access to it and their progress."),
            tr("Each learner gets a message: the course is not available from now on, please contact the manager."),
            online ? tr("Its lessons, attendance and progress are deleted.") : tr("Its lessons and videos are deleted."),
            ...(paid ? [tr("{{n}} payment record(s) are kept, so Finance and receipts stay correct.", { n: paid })] : [])
        ],
        confirmLabel: tr("Continue"), tone: "danger"
    });
    if (!goOn) return notDeleted;

    const really = await confirmDialog({
        title: tr("Last step: delete \"{{title}}\" for everyone?", { title }),
        message: tr("This cannot be undone."),
        typeToConfirm: title,
        confirmLabel: tr("Delete for everyone"), tone: "danger"
    });
    if (!really) return notDeleted;
    return send(url, { method: "DELETE", body: { confirmLearners: true, confirmTitle: title } });
};
