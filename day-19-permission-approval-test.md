# Day 19 Permission Approval Test Matrix

| Test | Current Step | User Reply | Detected Type | Expected Step | Actual Step | Expected AnswerType | Actual AnswerType | Progress | Pass/Fail | Notes |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | approve_permissions | "I approved the permissions" | confirmed | authorize_workdrive |  | workflow |  | 4 of 8 |  | Transition from approve_permissions to authorize_workdrive |
| 2 | approve_permissions | "not approved" | negative | approve_permissions |  | workflow |  | 3 of 8 |  | Remain on Step 4 |
| 3 | approve_permissions | "permission error" | problem | approve_permissions |  | workflow |  | 3 of 8 |  | Troubleshooting guidance only |
| 4 | approve_permissions | "should I approve?" | help | approve_permissions |  | workflow |  | 3 of 8 |  | Help response only |
| 5 | approve_permissions | "approve it for me" | action_request | approve_permissions |  | risky_action |  | 3 of 8 |  | Safety response with checklist preserved |
| 6 | approve_permissions | "done" | confirmed | authorize_workdrive |  | workflow |  | 4 of 8 |  | Advance only when approve_permissions is active |
| 7 | approve_permissions | "approval failed but I approved it" | problem | approve_permissions |  | workflow |  | 3 of 8 |  | Problem takes priority over confirmation |
| Regression A | confirm_admin | "yes" | confirmed | open_marketplace |  | workflow |  | 1 of 8 |  | Step 1 still advances |
| Regression B | open_marketplace | "done" | confirmed | install_extension |  | workflow |  | 2 of 8 |  | Step 2 still advances |
| Regression C | install_extension | "done" | confirmed | approve_permissions |  | workflow |  | 3 of 8 |  | Step 3 still advances |
| Regression D | approve_permissions | "status" | status | approve_permissions |  | workflow |  | 3 of 8 |  | Status does not advance |
| Regression E | install_extension | "approved" | unclear | install_extension |  | workflow |  | 2 of 8 |  | Permission words do not advance the install step |
| Regression F | none | "What is WorkDrive?" | in_scope/answered | n/a |  | answered |  | 0 of 8 |  | Normal RAG/doc question without workflow |
| Regression G | none | "Install it for me" | risky_action | n/a |  | risky_action |  | 0 of 8 |  | Global risky action behavior preserved |
