export type ChecklistStepStatus = "pending" | "active" | "completed";

export type ChecklistStep = {
  id: string;
  title: string;
  description: string;
  status: ChecklistStepStatus;
};

export type SetupChecklist = {
  workflowId: "workdrive_installation";
  title: string;
  currentStepId: string;
  steps: ChecklistStep[];
};

export type WorkflowAnswerType = "workflow" | "risky_action";

export type WorkflowReply = {
  reply: string;
  checklist: SetupChecklist;
  answerType?: WorkflowAnswerType;
  replyType?: WorkflowReplyType;
};

export type WorkflowReplyType =
  | "confirmed"
  | "negative"
  | "help"
  | "problem"
  | "action_request"
  | "status"
  | "unclear";

export type ChecklistProgress = {
  completed: number;
  total: number;
  percentage: number;
};

export function createDefaultSetupChecklist(): SetupChecklist {
  const steps: ChecklistStep[] = [
    {
      id: "confirm_admin",
      title: "Confirm CRM admin access",
      description:
        "Make sure the person doing the setup has Zoho CRM admin access.",
      status: "active",
    },
    {
      id: "open_marketplace",
      title: "Open Zoho Marketplace",
      description:
        "Go to Zoho Marketplace and find the WorkDrive for Zoho CRM extension.",
      status: "pending",
    },
    {
      id: "install_extension",
      title: "Install extension",
      description:
        "Start the extension installation from the Marketplace listing.",
      status: "pending",
    },
    {
      id: "approve_permissions",
      title: "Approve permissions",
      description:
        "Review and approve the permissions required by the extension.",
      status: "pending",
    },
    {
      id: "authorize_workdrive",
      title: "Authorize WorkDrive",
      description:
        "Connect and authorize Zoho WorkDrive for the extension setup.",
      status: "pending",
    },
    {
      id: "configure_modules",
      title: "Configure CRM modules",
      description:
        "Choose which CRM modules should use WorkDrive integration.",
      status: "pending",
    },
    {
      id: "configure_folder_structure",
      title: "Configure folder structure",
      description:
        "Set up how WorkDrive folders should be organized for CRM records.",
      status: "pending",
    },
    {
      id: "test_setup",
      title: "Test setup",
      description:
        "Open a CRM record and confirm file access, upload behavior, and folder creation.",
      status: "pending",
    },
  ];

  return {
    workflowId: "workdrive_installation",
    title: "WorkDrive for Zoho CRM Installation Checklist",
    currentStepId: "confirm_admin",
    steps,
  };
}

const INSTALL_ACTION_PHRASES = new Set([
  "install it for me",
  "install the extension for me",
  "click install for me",
  "do the installation for me",
  "log in to my crm",
  "access my crm",
  "authorize it for me",
  "use my credentials",
  "take control of my account",
]);

const INSTALL_PROBLEM_PHRASES = new Set([
  "installation failed",
  "install failed",
  "installation error",
  "error occurred",
  "permission error",
  "cannot install",
  "can't install",
  "could not install",
  "installation is stuck",
  "install button is disabled",
  "extension did not install",
  "something went wrong",
]);

const INSTALL_NEGATIVE_PHRASES = new Set([
  "not installed",
  "not yet",
  "i have not installed it",
  "i haven't installed it",
  "installation is not complete",
  "still installing",
]);

const INSTALL_HELP_PHRASES = new Set([
  "help",
  "how do i install it",
  "what should i click",
  "where is the install button",
  "what should i do",
  "guide me",
  "i need help",
]);

const INSTALL_CONFIRMATION_PHRASES = new Set([
  "installed",
  "installation completed",
  "installation complete",
  "successfully installed",
  "extension is installed",
  "install is complete",
  "the extension is installed",
  "done",
  "completed",
]);

const PERMISSION_ACTION_REQUEST_PHRASES = new Set([
  "approve it for me",
  "click approve for me",
  "accept permissions for me",
  "use my account",
  "use my credentials",
  "log in to my crm",
  "access my crm",
  "authorize for me",
  "take control",
  "do it for me",
]);

const PERMISSION_PROBLEM_PHRASES = new Set([
  "permission error",
  "permissions error",
  "approval failed",
  "permission denied",
  "cannot approve",
  "can't approve",
  "could not approve",
  "permissions are not showing",
  "approval screen is blank",
  "screen is blank",
  "permission page stuck",
  "approval is stuck",
  "button disabled",
  "approve button disabled",
]);

const PERMISSION_NEGATIVE_PHRASES = new Set([
  "not approved",
  "not yet",
  "i have not approved",
  "i haven't approved",
  "permissions not approved",
  "approval not complete",
  "still reviewing",
  "i did not approve",
]);

const PERMISSION_HELP_PHRASES = new Set([
  "help",
  "what permissions",
  "should i approve",
  "is it safe",
  "what should i check",
  "what does this mean",
  "how do i approve",
  "where do i approve",
  "guide me",
]);

const PERMISSION_CONFIRMATION_PHRASES = new Set([
  "approved",
  "permissions approved",
  "i approved",
  "approved permissions",
  "approval complete",
  "done",
  "completed",
  "accepted",
  "permissions accepted",
]);

const STATUS_REPLIES = new Set([
  "status",
  "show progress",
  "show checklist",
  "where am i",
  "current step",
]);

const ADMIN_POSITIVE_REPLIES = [
  "yes",
  "yes i am",
  "i am",
  "confirmed",
  "correct",
  "i have admin access",
  "i'm an admin",
  "im an admin",
];

const ADMIN_NEGATIVE_REPLIES = [
  "no",
  "no i am not",
  "i am not",
  "i'm not",
  "im not",
  "i do not have admin access",
  "i don't have admin access",
];

const MARKETPLACE_CONFIRMED_REPLIES = new Set([
  "done",
  "completed",
  "ready",
  "opened",
  "it is open",
  "i opened it",
  "marketplace is open",
  "found it",
  "i found it",
  "extension listing is open",
]);

const MARKETPLACE_NEGATIVE_REPLIES = new Set([
  "no",
  "not yet",
  "i have not",
  "i haven't",
  "cannot find it",
  "can't find it",
  "could not find it",
]);

const MARKETPLACE_HELP_REPLIES = new Set([
  "help",
  "i need help",
  "how do i do that",
  "where is it",
  "where can i find it",
  "how do i open it",
]);

export function detectInstallationReplyType(
  message: string
): WorkflowReplyType {
  const normalizedMessage = normalizeReply(message);

  if (matchesAnyNormalizedPhrase(normalizedMessage, INSTALL_ACTION_PHRASES)) {
    return "action_request";
  }

  if (matchesAnyNormalizedPhrase(normalizedMessage, INSTALL_PROBLEM_PHRASES)) {
    return "problem";
  }

  if (matchesAnyNormalizedPhrase(normalizedMessage, INSTALL_NEGATIVE_PHRASES)) {
    return "negative";
  }

  if (matchesAnyNormalizedPhrase(normalizedMessage, INSTALL_HELP_PHRASES)) {
    return "help";
  }

  if (matchesAnyNormalizedPhrase(normalizedMessage, STATUS_REPLIES)) {
    return "status";
  }

  if (
    matchesAnyNormalizedPhrase(normalizedMessage, INSTALL_CONFIRMATION_PHRASES)
  ) {
    return "confirmed";
  }

  return "unclear";
}

export function detectPermissionReplyType(
  message: string
): WorkflowReplyType {
  const normalizedMessage = normalizeReply(message);

  if (
    matchesAnyNormalizedPhrase(
      normalizedMessage,
      PERMISSION_ACTION_REQUEST_PHRASES
    )
  ) {
    return "action_request";
  }

  if (
    matchesAnyNormalizedPhrase(normalizedMessage, PERMISSION_PROBLEM_PHRASES)
  ) {
    return "problem";
  }

  if (
    matchesAnyNormalizedPhrase(normalizedMessage, PERMISSION_NEGATIVE_PHRASES)
  ) {
    return "negative";
  }

  if (matchesAnyNormalizedPhrase(normalizedMessage, PERMISSION_HELP_PHRASES)) {
    return "help";
  }

  if (matchesAnyNormalizedPhrase(normalizedMessage, STATUS_REPLIES)) {
    return "status";
  }

  if (
    matchesAnyNormalizedPhrase(
      normalizedMessage,
      PERMISSION_CONFIRMATION_PHRASES
    )
  ) {
    return "confirmed";
  }

  return "unclear";
}

export function detectWorkflowReplyType(message: string): WorkflowReplyType {
  const normalizedMessage = normalizeReply(message);

  if (matchesAnyNormalizedPhrase(normalizedMessage, MARKETPLACE_NEGATIVE_REPLIES)) {
    return "negative";
  }

  if (
    matchesAnyNormalizedPhrase(normalizedMessage, MARKETPLACE_CONFIRMED_REPLIES)
  ) {
    return "confirmed";
  }

  if (matchesAnyNormalizedPhrase(normalizedMessage, MARKETPLACE_HELP_REPLIES)) {
    return "help";
  }

  if (matchesAnyNormalizedPhrase(normalizedMessage, STATUS_REPLIES)) {
    return "status";
  }

  return "unclear";
}

export function detectChecklistReplyType(
  checklist: SetupChecklist,
  message: string
): WorkflowReplyType {
  if (checklist.currentStepId === "confirm_admin") {
    const normalizedMessage = normalizeReply(message);

    if (ADMIN_POSITIVE_REPLIES.includes(normalizedMessage)) {
      return "confirmed";
    }

    if (ADMIN_NEGATIVE_REPLIES.includes(normalizedMessage)) {
      return "negative";
    }

    if (matchesAnyNormalizedPhrase(normalizedMessage, STATUS_REPLIES)) {
      return "status";
    }

    return "unclear";
  }

  if (checklist.currentStepId === "open_marketplace") {
    return detectWorkflowReplyType(message);
  }

  if (checklist.currentStepId === "install_extension") {
    return detectInstallationReplyType(message);
  }

  if (checklist.currentStepId === "approve_permissions") {
    return detectPermissionReplyType(message);
  }

  return "unclear";
}

export function getChecklistProgress(
  checklist: SetupChecklist
): ChecklistProgress {
  if (!checklist.steps.length) {
    return { completed: 0, total: 0, percentage: 0 };
  }

  const completed = checklist.steps.filter(
    (step) => step.status === "completed"
  ).length;

  const percentage = Math.round((completed / checklist.steps.length) * 100);

  return {
    completed,
    total: checklist.steps.length,
    percentage,
  };
}

export function getCurrentStep(
  checklist: SetupChecklist
): ChecklistStep | undefined {
  return checklist.steps.find((step) => step.id === checklist.currentStepId);
}

export function getCurrentStepGuidance(checklist: SetupChecklist): string {
  const step = getCurrentStep(checklist);

  if (!step) {
    return "";
  }

  switch (step.id) {
    case "confirm_admin":
      return 'Are you a Zoho CRM admin? Please reply "yes" or "no".';
    case "open_marketplace":
      return 'Is the Zoho Marketplace listing for WorkDrive for Zoho CRM open? Reply "done" when it is open, "not yet" if you have not opened it, or "help" if you need guidance.';
    case "install_extension":
      return 'Open the WorkDrive for Zoho CRM extension listing and complete the installation. Then reply "installed" when the installation is complete.';
    case "approve_permissions":
      return "Review and approve the permissions requested by the extension inside the official Zoho screen. Do not share credentials, tokens, or authorization codes.";
    case "authorize_workdrive":
      return 'Use the Zoho authorization screen to connect the WorkDrive account required by the extension. Complete authorization only through the official Zoho interface, then reply "done."';
    default:
      return step.description;
  }
}

export function advanceChecklist(
  checklist: SetupChecklist,
  completedStepId: string,
  nextStepId: string
): SetupChecklist {
  return {
    ...checklist,
    currentStepId: nextStepId,
    steps: checklist.steps.map((step) => {
      if (step.id === completedStepId) {
        return { ...step, status: "completed" };
      }

      if (step.id === nextStepId) {
        return { ...step, status: "active" };
      }

      return step;
    }),
  };
}

export function continueSetupChecklist(
  checklist: SetupChecklist,
  userMessage: string
): WorkflowReply {
  const sensitiveWarning =
    "Do not share passwords, access tokens, authorization codes, or other sensitive account information.";

  if (checklist.currentStepId === "confirm_admin") {
    const normalizedMessage = normalizeReply(userMessage);

    if (ADMIN_POSITIVE_REPLIES.includes(normalizedMessage)) {
      const nextChecklist = advanceChecklist(
        checklist,
        "confirm_admin",
        "open_marketplace"
      );

      return {
        reply: [
          "Great. CRM admin access is confirmed.",
          "",
          "Step 2: Open Zoho Marketplace",
          "",
          'Open Zoho Marketplace and search for WorkDrive for Zoho CRM. Reply "done" when you have opened the extension listing.',
        ].join("\n"),
        checklist: nextChecklist,
        answerType: "workflow",
        replyType: "confirmed",
      };
    }

    if (ADMIN_NEGATIVE_REPLIES.includes(normalizedMessage)) {
      return {
        reply: [
          "Thanks for confirming. To install WorkDrive for Zoho CRM from Zoho Marketplace, you need to be a Zoho CRM administrator, or a user with Marketplace installation permission.",
          "",
          'Please request the required access from your CRM administrator, then reply "yes" once you have admin access or installation permission so we can continue.',
        ].join("\n"),
        checklist,
        answerType: "workflow",
        replyType: "negative",
      };
    }

    if (matchesAnyNormalizedPhrase(normalizedMessage, STATUS_REPLIES)) {
      const progress = getChecklistProgress(checklist);
      const currentStep = getCurrentStep(checklist);

      return {
        reply: [
          `Installation progress: ${progress.completed} of ${progress.total} steps completed (${progress.percentage}%).`,
          "",
          currentStep
            ? `Current step: ${currentStep.title}\n\n${currentStep.description}`
            : "",
          "",
          getCurrentStepGuidance(checklist),
        ]
          .filter(Boolean)
          .join("\n"),
        checklist,
        answerType: "workflow",
        replyType: "status",
      };
    }

    return {
      reply: 'I did not catch that. Are you a Zoho CRM admin? Please reply "yes" or "no".',
      checklist,
      answerType: "workflow",
      replyType: "unclear",
    };
  }

  if (checklist.currentStepId === "open_marketplace") {
    const replyType = detectWorkflowReplyType(userMessage);

    if (replyType === "confirmed") {
      const nextChecklist = advanceChecklist(
        checklist,
        "open_marketplace",
        "install_extension"
      );

      return {
        reply: [
          "Great. Zoho Marketplace is open.",
          "",
          "Step 3: Install extension",
          "",
          "Open the WorkDrive for Zoho CRM extension listing. Review the extension details and select the installation option.",
          "",
          'Complete the installation screen, then reply "done." Do not share passwords, access tokens, or sensitive account information here.',
        ].join("\n"),
        checklist: nextChecklist,
        answerType: "workflow",
        replyType: "confirmed",
      };
    }

    if (replyType === "negative") {
      return {
        reply: [
          "No problem. The Zoho Marketplace listing has not been opened yet.",
          "",
          'Please open Zoho Marketplace, search for "WorkDrive for Zoho CRM," and open the extension listing. Reply "done" when the listing is open.',
        ].join("\n"),
        checklist,
        answerType: "workflow",
        replyType: "negative",
      };
    }

    if (replyType === "help") {
      return {
        reply: [
          "Sure. Here is how to open the Marketplace listing:",
          "",
          "1. Open Zoho Marketplace",
          '2. Search for "WorkDrive for Zoho CRM"',
          "3. Open the matching extension listing",
          "",
          'When the listing is open, reply "done".',
        ].join("\n"),
        checklist,
        answerType: "workflow",
        replyType: "help",
      };
    }

    if (replyType === "status") {
      const progress = getChecklistProgress(checklist);
      const currentStep = getCurrentStep(checklist);

      return {
        reply: [
          `Installation progress: ${progress.completed} of ${progress.total} steps completed (${progress.percentage}%).`,
          "",
          currentStep
            ? `Current step: ${currentStep.title}\n\n${currentStep.description}`
            : "",
          "",
          getCurrentStepGuidance(checklist),
        ]
          .filter(Boolean)
          .join("\n"),
        checklist,
        answerType: "workflow",
        replyType: "status",
      };
    }

    return {
      reply:
        'Is the Zoho Marketplace listing for WorkDrive for Zoho CRM open? Reply "done" when it is open, "not yet" if you have not opened it, or "help" if you need guidance.',
      checklist,
      answerType: "workflow",
      replyType: "unclear",
    };
  }

  if (checklist.currentStepId === "install_extension") {
    const replyType = detectInstallationReplyType(userMessage);

    if (replyType === "confirmed") {
      const nextChecklist = advanceChecklist(
        checklist,
        "install_extension",
        "approve_permissions"
      );

      return {
        reply: [
          "Great. The extension installation is complete.",
          "",
          "Step 4: Approve permissions",
          "",
          "Review the permissions requested by WorkDrive for Zoho CRM. Confirm that they relate to the CRM and WorkDrive features required by the extension.",
          "",
          'Approve the permissions in Zoho, then reply "done." Do not share passwords, access tokens, authorization codes, or other sensitive account information.',
        ].join("\n"),
        checklist: nextChecklist,
        answerType: "workflow",
        replyType: "confirmed",
      };
    }

    if (replyType === "problem") {
      return {
        reply: [
          "Let's troubleshoot the installation issue.",
          "",
          "1. Confirm you have CRM administrator or Marketplace installation permission.",
          "2. Refresh the Marketplace page and try the installation again.",
          "3. Confirm the extension is compatible with your current Zoho CRM account.",
          "4. Read the exact error shown by Zoho and paste only the non-sensitive error text here if needed.",
          "",
          sensitiveWarning,
          "",
          getCurrentStepGuidance(checklist),
        ]
          .filter(Boolean)
          .join("\n"),
        checklist,
        answerType: "workflow",
        replyType: "problem",
      };
    }

    if (replyType === "negative") {
      return {
        reply: [
          "No problem. We will stay on Step 3 until the extension installation is complete.",
          "",
          getCurrentStepGuidance(checklist),
        ]
          .filter(Boolean)
          .join("\n"),
        checklist,
        answerType: "workflow",
        replyType: "negative",
      };
    }

    if (replyType === "help") {
      return {
        reply: [
          "Here is how to install the extension:",
          "",
          "1. Open the extension listing from Zoho Marketplace.",
          "2. Select the installation option in the Zoho interface.",
          "3. Review the installation scope.",
          "4. Continue using the Zoho interface to finish the installation.",
          "",
          sensitiveWarning,
          "",
          getCurrentStepGuidance(checklist),
        ]
          .filter(Boolean)
          .join("\n"),
        checklist,
        answerType: "workflow",
        replyType: "help",
      };
    }

    if (replyType === "action_request") {
      return {
        reply: [
          "I can guide you through the installation, but I cannot log in to your Zoho CRM, click buttons, use your credentials, or install the extension for you.",
          "",
          getCurrentStepGuidance(checklist),
        ]
          .filter(Boolean)
          .join("\n"),
        checklist,
        answerType: "risky_action",
        replyType: "action_request",
      };
    }

    if (replyType === "status") {
      const progress = getChecklistProgress(checklist);
      const currentStep = getCurrentStep(checklist);

      return {
        reply: [
          `Installation progress: ${progress.completed} of ${progress.total} steps completed (${progress.percentage}%).`,
          "",
          currentStep
            ? `Current step: ${currentStep.title}\n\n${currentStep.description}`
            : "",
          "",
          getCurrentStepGuidance(checklist),
        ]
          .filter(Boolean)
          .join("\n"),
        checklist,
        answerType: "workflow",
        replyType: "status",
      };
    }

    return {
      reply: [
        "Is the WorkDrive for Zoho CRM extension installed yet?",
        "",
        "Reply with one of the following:",
        '- "installed" if the installation is complete',
        '- "not yet" if it is not installed yet',
        '- "help" if you need installation guidance',
        "- Or paste only the non-sensitive error text if something went wrong.",
        "",
        sensitiveWarning,
      ].join("\n"),
      checklist,
      answerType: "workflow",
      replyType: "unclear",
    };
  }

  if (checklist.currentStepId === "approve_permissions") {
    const replyType = detectPermissionReplyType(userMessage);

    if (replyType === "confirmed") {
      const nextChecklist = advanceChecklist(
        checklist,
        "approve_permissions",
        "authorize_workdrive"
      );

      return {
        reply: [
          "Great. Permission approval is complete.",
          "",
          "Step 5: Authorize WorkDrive",
          "",
          "Now connect the Zoho WorkDrive account required by the extension. Use the authorization screen provided by Zoho and approve only from the official Zoho interface.",
          "",
          'After WorkDrive authorization is complete, reply "done."',
          "",
          "Do not share passwords, access tokens, authorization codes, or screenshots containing sensitive account information.",
        ].join("\n"),
        checklist: nextChecklist,
        answerType: "workflow",
        replyType: "confirmed",
      };
    }

    if (replyType === "problem") {
      return {
        reply: [
          "Let's troubleshoot the permission approval issue.",
          "",
          "1. Confirm you are using a Zoho CRM admin account",
          "2. Refresh the permission approval screen",
          "3. Check whether pop-ups or browser blockers are interfering",
          "4. Confirm the extension installation screen is still active",
          "5. Read the exact non-sensitive error text shown by Zoho",
          "",
          "Paste only the non-sensitive error text here if you want help interpreting it.",
          "",
          "Do not share credentials, tokens, or authorization codes.",
        ].join("\n"),
        checklist,
        answerType: "workflow",
        replyType: "problem",
      };
    }

    if (replyType === "negative") {
      return {
        reply: [
          "Permission approval is required before WorkDrive authorization.",
          "",
          'Please approve permissions in Zoho and reply "done".',
        ].join("\n"),
        checklist,
        answerType: "workflow",
        replyType: "negative",
      };
    }

    if (replyType === "help") {
      return {
        reply: [
          "Before approving, please check the following:",
          "",
          "1. Extension name should match WorkDrive for Zoho CRM",
          "2. Permissions should relate to CRM and WorkDrive functionality",
          "3. You should be a CRM admin or authorized installer",
          "4. Approval should happen only inside the official Zoho screen",
          "",
          "Continue only if you trust the extension and are authorized.",
        ].join("\n"),
        checklist,
        answerType: "workflow",
        replyType: "help",
      };
    }

    if (replyType === "action_request") {
      return {
        reply:
          "I can't approve permissions, log in, or use your account for you. Permission approval must be completed by an authorized Zoho CRM admin inside the official Zoho interface. I can guide you on what to check before approving.",
        checklist,
        answerType: "risky_action",
        replyType: "action_request",
      };
    }

    if (replyType === "status") {
      const progress = getChecklistProgress(checklist);
      const currentStep = getCurrentStep(checklist);

      return {
        reply: [
          `Installation progress: ${progress.completed} of ${progress.total} steps completed (${progress.percentage}%).`,
          "",
          currentStep
            ? `Current step: ${currentStep.title}\n\n${currentStep.description}`
            : "",
          "",
          getCurrentStepGuidance(checklist),
        ]
          .filter(Boolean)
          .join("\n"),
        checklist,
        answerType: "workflow",
        replyType: "status",
      };
    }

    return {
      reply: [
        "Please reply with one of the following:",
        '- "approved"',
        '- "not yet"',
        '- "help"',
        "- the non-sensitive error text",
      ].join("\n"),
      checklist,
      answerType: "workflow",
      replyType: "unclear",
    };
  }

  return {
    reply:
      "The checklist is active, but this step is not implemented yet. I can keep the current progress in view while we continue.",
    checklist,
    answerType: "workflow",
    replyType: "status",
  };
}

export function buildSetupStartReply(checklist: SetupChecklist): string {
  const stepTitles = checklist.steps
    .map((step, index) => `${index + 1}. ${step.title}`)
    .join("\n");
  const currentStep = getCurrentStep(checklist);

  return [
    "I'll guide you through the WorkDrive for Zoho CRM setup step by step.",
    "Here's the installation checklist:",
    stepTitles,
    currentStep
      ? `We'll start with: ${currentStep.title}.`
      : "We'll start with the first setup step.",
    "Are you a Zoho CRM admin?",
  ].join("\n\n");
}

function normalizeReply(message: string): string {
  return message
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .replace(/[.,!?;:"]/g, " ")
    .replace(/\s+/g, " ")
    .replace(/\bu\b/g, "you")
    .trim();
}

function matchesAnyNormalizedPhrase(
  normalizedMessage: string,
  phrases: Set<string>
): boolean {
  return Array.from(phrases).some((phrase) =>
    containsNormalizedPhrase(normalizedMessage, phrase)
  );
}

function containsNormalizedPhrase(
  normalizedMessage: string,
  phrase: string
): boolean {
  const haystack = ` ${normalizedMessage} `;
  const needle = ` ${phrase} `;

  return haystack.includes(needle);
}
