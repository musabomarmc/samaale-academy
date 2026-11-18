import { useT } from "../i18n/online.js";
const STATUS_STYLES = {
    active: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400",
    pending: "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400",
    suspended: "bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-400",
    rejected: "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400",
    deleted: "bg-gray-100 text-gray-500 line-through dark:bg-gray-800 dark:text-gray-500"
};

const StatusBadge = ({ status = "active" }) => {
    const t = useT();
    return (<span className={`text-xs font-semibold px-2 py-0.5 rounded-full capitalize ${STATUS_STYLES[status] || STATUS_STYLES.active}`}>{t(status)}</span>);
};

export default StatusBadge;
