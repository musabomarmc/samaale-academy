import { Smartphone } from "lucide-react";
import { courseThemes } from "../shared/themes.js";
import Introduction from "./Lessons/1-Introduction.jsx";
import Components from "./Lessons/2-Components.jsx";
import Modal from "./Lessons/3-Modal.jsx";
import ActivityIndicator from "./Lessons/4-ActivityIndicator.jsx";
import Alert from "./Lessons/5-Alert.jsx";
import StatusBar from "./Lessons/6-StatusBar.jsx";
import CustomComponents from "./Lessons/7-CustomComponents.jsx";
import TextInput from "./Lessons/8-TextInput.jsx";
import KeyboardAvoidingView from "./Lessons/9-KeyboardAvoidingView.jsx";
import Switch from "./Lessons/10-Switch.jsx";
import SafeAreaView from "./Lessons/11-SafeAreaView.jsx";
import StylingReactNative from "./Lessons/12-StylingReactNative.jsx";
import { tr } from "../../../i18n/online.js";

export const reactNativeCourse = {
    name: "React Native",
    icon: Smartphone,
    theme: courseThemes.reactNative,
    basePath: "/react-native-course",
    instructor: { name: "Musab Omar Abdulle", image: "/images/musabOmar.png" },
    get title() { return tr("React Native, in practice"); },
    get eyebrow() { return tr("Samaale Academy / Learning path"); },
    get description() { return tr("Use your React skills to build native mobile apps for Android and iOS with Expo."); },
    get level() { return tr("Intermediate"); },
    sections: [
        {
            id: "fundamentals",
            get label() { return tr("Foundations"); },
            get title() { return tr("Getting started with React Native"); },
            lessons: [
                {
                    id: "introduction",
                    slug: "introduction",
                    get title() { return tr("Introduction to React Native"); },
                    duration: "20 min",
                    component: Introduction
                },
                {
                    id: "components",
                    slug: "components",
                    get title() { return tr("Core components"); },
                    duration: "35 min",
                    component: Components
                },
            ]
        },
        {
            id: "feedback",
            get label() { return tr("Feedback & overlays"); },
            get title() { return tr("Talking to the user"); },
            lessons: [
                {
                    id: "modal",
                    slug: "modal",
                    get title() { return tr("Modal"); },
                    duration: "12 min",
                    component: Modal
                },
                {
                    id: "activity-indicator",
                    slug: "activity-indicator",
                    get title() { return tr("ActivityIndicator"); },
                    duration: "8 min",
                    component: ActivityIndicator
                },
                {
                    id: "alert",
                    slug: "alert",
                    get title() { return tr("Alert"); },
                    duration: "8 min",
                    component: Alert
                },
                {
                    id: "status-bar",
                    slug: "status-bar",
                    get title() { return tr("StatusBar"); },
                    duration: "10 min",
                    component: StatusBar
                },
            ]
        },
        {
            id: "building-ui",
            get label() { return tr("Building UI"); },
            get title() { return tr("Inputs, layout, and reuse"); },
            lessons: [
                {
                    id: "custom-components",
                    slug: "custom-components",
                    get title() { return tr("Custom components"); },
                    duration: "15 min",
                    component: CustomComponents
                },
                {
                    id: "text-input",
                    slug: "text-input",
                    get title() { return tr("TextInput"); },
                    duration: "15 min",
                    component: TextInput
                },
                {
                    id: "keyboard-avoiding-view",
                    slug: "keyboard-avoiding-view",
                    get title() { return tr("KeyboardAvoidingView"); },
                    duration: "12 min",
                    component: KeyboardAvoidingView
                },
                {
                    id: "switch",
                    slug: "switch",
                    get title() { return tr("Switch"); },
                    duration: "10 min",
                    component: Switch
                },
                {
                    id: "safe-area-view",
                    slug: "safe-area-view",
                    get title() { return tr("SafeAreaView"); },
                    duration: "10 min",
                    component: SafeAreaView
                },
            ]
        },
        {
            id: "styling",
            get label() { return tr("Styling"); },
            get title() { return tr("Making it look good"); },
            lessons: [
                {
                    id: "styling-react-native",
                    slug: "styling",
                    get title() { return tr("Styling React Native"); },
                    duration: "35 min",
                    component: StylingReactNative
                },
            ]
        },
    ]
};
