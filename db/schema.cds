using {
    cuid,
    managed
} from '@sap/cds/common';

namespace capworkshop;

entity Products : cuid, managed {
    key productId : String(10);
        name      : String(100);
        category  : String(50);
        price     : Decimal(9, 2);
        stock     : Integer;
}

entity Orders : cuid, managed {
    key orderId  : String(10);
        product  : Association to Products;
        quantity : Integer;
        total    : Decimal(9, 2);
}
