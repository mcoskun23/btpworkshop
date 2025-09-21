using { capworkshop as my } from '../db/schema.cds';

@path : '/service/capworkshopService'
service capworkshopService
{
    entity Products as
        projection on my.Products;

    entity Orders as
        projection on my.Orders;

    action GetOrderDetail
    (
        OrderId : String(100)
    )
    returns String;
}

annotate capworkshopService with @requires :
[
    'authenticated-user'
];
