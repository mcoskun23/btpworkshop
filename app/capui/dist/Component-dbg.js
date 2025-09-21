sap.ui.define([
    "sap/ui/core/UIComponent",
    "btp/workshop/capui/model/models",
    "./controller/MessageHandler",
], (UIComponent, models, MessageHandler) => {
    "use strict";

    return UIComponent.extend("btp.workshop.capui.Component", {
        metadata: {
            manifest: "json",
            interfaces: [
                "sap.ui.core.IAsyncContentCreation"
            ]
        },

        init() {
            // call the base component's init function
            UIComponent.prototype.init.apply(this, arguments);

            // set the device model
            this.setModel(models.createDeviceModel(), "device");
            this.setModel(models.createMessageModel(), "message");

            this.messageHandler = new MessageHandler(this);

            // enable routing
            this.getRouter().initialize();
        }
    });
});