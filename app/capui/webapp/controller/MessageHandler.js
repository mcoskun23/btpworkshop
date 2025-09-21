sap.ui.define([
    "sap/ui/base/Object",
    "sap/ui/core/library",
    "sap/ui/core/message/Message",
    "sap/ui/core/message/ControlMessageProcessor",
    "sap/m/MessageView",
    "sap/m/MessageItem",
    "sap/m/Dialog",
    "sap/m/Button",
    'sap/ui/core/IconPool',
    'sap/m/Bar',
    'sap/m/Title',
    'sap/m/ResponsivePopover'
], function (
    BaseObject,
    coreLibrary,
    CoreMessage,
    ControlMessageProcessor,
    MessageView,
    MessageItem,
    Dialog,
    Button,
    IconPool,
    Bar,
    Title,
    ResponsivePopover
) {
    "use strict";

    const TitleLevel = coreLibrary.TitleLevel;

    return BaseObject.extend("btp.workshop.capui.controller.MessageHandler", {
        constructor: function (component) {
            this.component = component;
            this.messageManager = sap.ui.getCore().getMessageManager();
            this.messageModel = this.messageManager.getMessageModel();
            this.processor = new sap.ui.core.message.ControlMessageProcessor();
            this.messageManager.registerMessageProcessor(this.processor);

            const tryRegisterRoot = () => {
                const root = component && typeof component.getRootControl === "function" ? component.getRootControl() : null;
                if (root) {
                    this.messageManager.registerObject(root, true);
                    return true;
                }
                return false;
            };
            if (!tryRegisterRoot()) {
                let attempts = 0;
                const t = setInterval(() => {
                    if (tryRegisterRoot() || ++attempts >= 50) clearInterval(t);
                }, 100);
            }

            const model = component.getModel();

            const fnRequestSent = () => {
                this.messageManager.removeAllMessages();
                const r = component.getRootControl && component.getRootControl();
                r && r.getModel("message") && r.getModel("message").setData(this.messageModel.getData());
                sap.ui.core.BusyIndicator.show();
            };

            const fnRequestDone = () => {
                const messages = this.messageModel.getData();
                messages.forEach(msg => msg.setPersistent && msg.setPersistent(true));
                this._removeDuplicateMessages();
                const r = component.getRootControl && component.getRootControl();
                if (messages.length > 0 && r && r.getModel("message")) {
                    r.getModel("message").setData(this.messageModel.getData());
                }
                sap.ui.core.BusyIndicator.hide();
            };

            const attachIfExists = (methodName, handler) => {
                if (model && typeof model[methodName] === "function") {
                    model[methodName](handler);
                    return true;
                }
                return false;
            };

            const attachAllRequestEvents = () => {
                attachIfExists("attachRequestSent", fnRequestSent);
                attachIfExists("attachRequestCompleted", fnRequestDone);
                attachIfExists("attachRequestFailed", fnRequestDone);
                attachIfExists("attachBatchRequestSent", fnRequestSent);
                attachIfExists("attachBatchRequestCompleted", fnRequestDone);
                attachIfExists("attachBatchRequestFailed", fnRequestDone);
            };

            attachIfExists("attachMetadataFailed", fnRequestDone);

            let metaReadyPromise = null;
            if (model && typeof model.metadataLoaded === "function") {
                metaReadyPromise = model.metadataLoaded();
            } else if (model && model.getMetaModel && model.getMetaModel()) {
                const mm = model.getMetaModel();
                if (mm && typeof mm.requestObject === "function") {
                    metaReadyPromise = mm.requestObject("/");
                }
            }

            Promise.resolve(metaReadyPromise).catch(() => { }).finally(attachAllRequestEvents);

            const mm = this.messageManager;
            if (mm && typeof mm.attachMessageChange === "function") {
                mm.attachMessageChange(() => {
                    this._removeDuplicateMessages();
                    const r = component.getRootControl && component.getRootControl();
                    r && r.getModel("message") && r.getModel("message").setData(this.messageModel.getData());
                });
            }
        },

        _addMessage: function (msg) {
            const typeEnum = coreLibrary.MessageType[msg.type] || coreLibrary.MessageType.Error;

            this.messageManager.addMessages(new CoreMessage({
                message: msg.message || "",
                description: msg.description || "",
                type: typeEnum,
                code: msg.code || "",
                persistent: true,
                processor: this.processor,
                target: ""
            }));
        },

        _removeDuplicateMessages() {
            const allMessages = this.messageModel.getData();
            const uniqueTextSet = new Set();
            const uniqueMessages = [];

            allMessages.forEach(msg => {
                if (!uniqueTextSet.has(msg.message)) {
                    uniqueTextSet.add(msg.message);
                    uniqueMessages.push(msg);
                }
            });

            this.messageModel.setData(uniqueMessages);
        },

        _showMessagePopover(button) {
            if (!this.popover) {

                const { messageView, backButton } = this._createMessageView();


                this.popover = new ResponsivePopover({
                    placement: "Top",
                    customHeader: new Bar({
                        contentLeft: [backButton],
                        contentMiddle: [
                            new Title({ text: "Messages" })
                        ]
                    }),
                    contentWidth: "20%",
                    contentHeight: "40%",
                    verticalScrolling: false,
                    modal: true,
                    content: [messageView],
                    endButton: new Button({
                        press: () => {
                            this.popover.close();
                            this.popover.destroy();
                            this.popover = undefined;
                        },
                        text: "Close"
                    }),
                });

                this.popover.openBy(button)

            }
        },

        _showMessageDialog() {

            if (!this.dialog) {
                const { messageView, backButton } = this._createMessageView();

                this.dialog = new Dialog({
                    resizable: false,
                    stretch: sap.ui.Device.system.phone,
                    content: messageView,
                    state: 'Information',
                    beginButton: new Button({
                        press: () => {
                            this.dialog.close();
                            this.dialog.destroy();
                            this.dialog = undefined;
                        },
                        text: "Close"
                    }),
                    customHeader: new Bar({
                        contentLeft: [backButton],
                        contentMiddle: [
                            new Title({
                                text: "Messages",
                                level: TitleLevel.H1
                            })
                        ]
                    }),
                    contentHeight: "50%",
                    contentWidth: "50%",
                    verticalScrolling: false
                });

                messageView.navigateBack();
                this.dialog.open();
            }
        },


        _createMessageView() {
            const messageTemplate = new MessageItem({
                type: '{type}',
                title: '{message}',
                description: '{message}',
            });

            const messageView = new MessageView({
                showDetailsPageHeader: false,
                itemSelect: () => {
                    backButton.setVisible(true);
                },
                items: {
                    path: "/",
                    template: messageTemplate
                }
            });

            const backButton = new Button({
                icon: IconPool.getIconURI("nav-back"),
                visible: false,
                press: (event) => {
                    messageView.navigateBack();
                    event.getSource().setVisible(false)
                }
            });

            messageView.setModel(this.messageModel);

            return { messageView, backButton };
        },

        showMessage: function (type, message, description = "", code = "") {
            this._addMessage({ type, message, description, code });
            this._removeDuplicateMessages();

            // this._showMessageDialog();
            this.component.getRootControl().getModel("message").setData(this.messageModel.getData());
        }
    });
});