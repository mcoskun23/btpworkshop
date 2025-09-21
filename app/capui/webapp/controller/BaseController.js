sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/core/UIComponent",
    "./MessageHandler"
], function (Controller, UIComponent, MessageHandler) {
    "use strict";

    const GROUP_DIRECT = "$direct";
    const GROUP_AUTO = "$auto";

    function keyPredicate(key) {
        const enc = (v) => typeof v === "string" ? `'${v.replace(/'/g, "''")}'` : String(v);
        return "(" + Object.entries(key).map(([k, v]) => `${k}=${enc(v)}`).join(",") + ")";
    }

    return Controller.extend("btp.workshop.capui.controller.BaseController", {

        /**
         * Convenience method for getting the view model by name.
         * @public
         * @param {string} [sName] the model name
         * @returns {sap.ui.model.Model} the model instance
         */
        getModel(sName) {
            return this.getView().getModel(sName);
        },

        /**
         * Convenience method for setting the view model.
         * @public
         * @param {sap.ui.model.Model} oModel the model instance
         * @param {string} sName the model name
         * @returns {sap.ui.mvc.View} the view instance
         */
        setModel(oModel, sName) {
            return this.getView().setModel(oModel, sName);
        },

        /**
         * Getter for the resource bundle.
         * @public
         * @returns {sap.ui.model.resource.ResourceModel} the resourceModel of the component
         */
        getResourceBundle() {
            return this.getOwnerComponent().getModel("i18n").getResourceBundle();
        },

        getRouter() {
            return UIComponent.getRouterFor(this);
        },

        async openDialog(dialogId, fragmentName) {
            return new Promise(async (resolve, reject) => {
                try {
                    let dialog = this.byId(dialogId);

                    dialog ??= await this.loadFragment({
                        id: this.getView().getId(),
                        name: fragmentName,
                        controller: this
                    });

                    dialog.open();
                    resolve(dialog);

                } catch (error) {
                    reject(error);
                }
            });
        },

        async closeDialog(dialog) {
            dialog.destroy();
            dialog = undefined;
        },

        _readEntitySet(entitySet, filters, expand, model) {
            return new Promise((resolve, reject) => {
                if (!model) model = this.getModel();

                const params = {
                    success: resolve,
                    error: reject,
                    filters: filters
                };

                if (expand) {
                    params.urlParameters = {
                        "$expand": expand
                    };
                }

                model.read(`/${entitySet}`, params);

            });
        },

        _createEntity(entitySet, payload, model) {
            return new Promise((resolve, reject) => {
                if (!model) model = this.getModel();

                const params = {
                    success: resolve,
                    error: reject
                };

                model.create(`/${entitySet}`, payload, params);
            });
        },

        _readEntity(entitySet, key, expand, model) {
            return new Promise((resolve, reject) => {
                if (!model) model = this.getModel();

                model.metadataLoaded().then(() => {
                    const path = model.createKey(entitySet, key);

                    const params = {
                        success: resolve,
                        error: reject
                    };

                    if (expand) {
                        params.urlParameters = {
                            "$expand": expand
                        };
                    }

                    model.read(`/${path}`, params);
                });
            });
        },

        _updateEntity(entitySet, key, payload, model) {
            return new Promise((resolve, reject) => {
                if (!model) model = this.getModel();

                model.metadataLoaded().then(() => {
                    const path = model.createKey(entitySet, key);

                    const params = {
                        success: resolve,
                        error: reject
                    };

                    model.update(`/${path}`, payload, params);
                });
            });
        },

        _deleteEntity(entitySet, key, model) {
            return new Promise((resolve, reject) => {
                if (!model) model = this.getModel();
                model.metadataLoaded().then(() => {
                    const path = model.createKey(entitySet, key);

                    const params = {
                        success: resolve,
                        error: reject
                    };

                    model.remove(`/${path}`, params);
                });
            });
        },

        _callFunction(path, method, urlParams, model) {
            return new Promise((resolve, reject) => {
                if (!model)
                    model = this.getModel();

                const params = {
                    method: method,
                    urlParameters: urlParams,
                    success: resolve,
                    error: reject
                };

                model.callFunction(`/${path}`, params);
            });
        },

        async _readEntityV4(entitySet, id, expand, model) {
            model = model || this.getModel();
            const filter = new sap.ui.model.Filter("ID", sap.ui.model.FilterOperator.EQ, id)

            const params = {};
            if (expand) params.$expand = expand;

            const list = model.bindList(`/${entitySet}`, undefined, undefined,
                filter,
                params
            );

            const resp = await list.requestContexts();
            return resp.map(x => x.getObject());
        },

        async _createEntityV4(entitySet, payload, model) {
            model = model || this.getModel();
            const list = model.bindList(`/${entitySet}`);
            const resp = list.create(payload);
            await resp.created();
            return resp.getObject();
        },

        async _updateEntityV4(entitySet, id, payload, model) {
            model = model || this.getModel();

            const list = model.bindList(`/${entitySet}`);
            const filter = new sap.ui.model.Filter("ID", sap.ui.model.FilterOperator.EQ, id)
            list.filter(filter);

            const resp = await list.requestContexts();
            if (!resp[0]) throw new Error("Güncellenecek kayıt bulunamadı.");

            for (const [prop, val] of Object.entries(payload || {})) {
                resp[0].setProperty(prop, val);
            }

            return resp[0].getObject();
        },

        async _deleteEntityV4(entitySet, id, model) {
            model = model || this.getModel();
            const list = model.bindList(`/${entitySet}`);
            const filter = new sap.ui.model.Filter("ID", sap.ui.model.FilterOperator.EQ, id)
            list.filter(filter);

            const resp = await list.requestContexts();
            if (!resp[0]) throw new Error("Silinecek kayıt bulunamadı.");

            await resp[0].delete();
            return true;
        },

        async _callActionV4(actionPath, params = {}, model) {
            model = model || this.getModel();
 
            const op = model.bindContext(`/${actionPath}(...)`);      
            Object.entries(params || {}).forEach(([k, v]) => op.setParameter(k, v));

            if (typeof op.invoke === "function") {
                await op.invoke();
            } else {
                await op.execute();
            }
            const ctx = op.getBoundContext();
            return ctx ? ctx.getObject() : null;
        },

        onMessageButtonPress(event) {
            const mh = new MessageHandler(this.getOwnerComponent());
            mh._showMessagePopover(event.getSource());
        },

        showMessage(type, message, description = "", code = "") {
            const mh = new MessageHandler(this.getOwnerComponent());
            mh.showMessage(type, message, description, code);
        },
    });
});