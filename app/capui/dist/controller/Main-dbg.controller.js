sap.ui.define([
    "./BaseController",
    "sap/m/MessageBox",
], (BaseController, MessageBox) => {
    "use strict";

    return BaseController.extend("btp.workshop.capui.controller.Main", {
        onInit() {
        },

        async onPressCreateOrder() {
            await this.openDialog("createOrder", "btp.workshop.capui.view.fragment.order.Create");
        },

        async onPressAddProduct() {
            await this.openDialog("createProduct", "btp.workshop.capui.view.fragment.product.Create");
        },

        onCloseDialog(event) {
            if (event && typeof event.resolve === "function") { //handle escape
                event.reject();
            } else {
                this.closeDialog(event?.getSource()?.getParent()?.getParent());
            }
        },

        async onSaveProduct(event) {
            try {
                const data = this.getModel("model").getData();

                const payload = {
                    productId: String(data.productId || "").trim(),
                    name: String(data.name || "").trim(),
                    category: String(data.category || "").trim(),
                    price: (data.price === "" || data.price == null)
                        ? null
                        : String(Number(data.price).toFixed(2)),
                    stock: (data.stock === "" || data.stock == null)
                        ? null
                        : parseInt(data.stock, 10)
                };

                const response = await this._createEntityV4("Products", payload);

                this.getModel().refresh();
                this.closeDialog(event?.getSource()?.getParent()?.getParent());
            } catch (error) {
                throw error;
            }
        },

        async onSaveOrder(event) {
            try {
                const data = this.getModel("model").getData();

                const payload = {
                    product_ID: data.product,
                    total: (data.total === "" || data.total == null)
                        ? null
                        : String(Number(data.total).toFixed(2)),
                    quantity: (data.quantity === "" || data.quantity == null)
                        ? null
                        : parseInt(data.quantity, 10)
                };

                const response = await this._createEntityV4("Orders", payload);

                this.getModel().refresh();
                this.closeDialog(event?.getSource()?.getParent()?.getParent());
            } catch (error) {
                throw error;
            }
        },

        async onDeleteProduct(event) {
            try {
                const id = event?.getParameter("listItem")?.getBindingContext()?.getObject()?.ID;
                const response = await this._deleteEntityV4("Products", id);
                // const response = await this._readEntityV4("Products", id);
                // const response = await this._readEntityV4("Orders", id, "product");
                // const response = await this._updateEntityV4("Products", id, { name: "test12" });
                this.getModel().refresh();
            } catch (error) {
                throw error;
            }
        },

        async onDeleteOrder(event) {
            try {
                const id = event?.getParameter("listItem")?.getBindingContext()?.getObject()?.ID;
                const response = await this._deleteEntityV4("Orders", id);
                this.getModel().refresh();
            } catch (error) {
                throw error;
            }
        },

        async onTriggerAction(event) {
            const id = event?.getSource()?.getBindingContext()?.getObject()?.ID;

            const response = await this._callActionV4("GetOrderDetail", { OrderId: id });

            MessageBox.information(response?.value);
        }
    });
});